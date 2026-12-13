document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const carId = urlParams.get('id');
  if (!carId) {
    window.location.href = 'catalog.html';
    return;
  }

  try {
    const res = await fetch(`/api/cars/${carId}`);
    if (!res.ok) throw new Error('Не найдено');
    const car = await res.json();

    document.getElementById('car-title').textContent = `${car.brand} ${car.model} ${car.year}`;
    
    const priceEl = document.getElementById('car-price');
    if (priceEl) priceEl.textContent = `${car.price.toLocaleString('ru-RU')} ₽`;
    
    // Характеристики
    document.getElementById('car-specs').innerHTML = `
      <li><span>Марка</span> <strong>${escapeHTML(car.brand)}</strong></li>
      <li><span>Модель</span> <strong>${escapeHTML(car.model)}</strong></li>
      <li><span>Год выпуска</span> <strong>${car.year}</strong></li>
      <li><span>Тип кузова</span> <strong>${escapeHTML(car.body)}</strong></li>
      <li><span>Двигатель</span> <strong>${escapeHTML(car.engine)}</strong></li>
      <li><span>Мощность</span> <strong>${car.power} л.с.</strong></li>
      <li><span>Коробка передач</span> <strong>${escapeHTML(car.transmission)}</strong></li>
      <li><span>Привод</span> <strong>${escapeHTML(car.drive)}</strong></li>
      <li><span>Пробег</span> <strong>${car.mileage.toLocaleString('ru-RU')} км</strong></li>
    `;

    const descEl = document.getElementById('car-description-text');
    if (descEl) descEl.textContent = car.description; // textContent безопасен

    // Карусель
    const wrapper = document.getElementById('swiper-wrapper');
    if (wrapper) {
      const MAX_PHOTOS = 10;
      const pathParts = car.image_url.split('.');
      const baseName = pathParts[0];
      const extension = pathParts[1];
      
      const possibleImages = [`/static/${car.image_url}`];
      for (let i = 2; i <= MAX_PHOTOS; i++) {
        possibleImages.push(`/static/${baseName}-${i}.${extension}`);
      }

      const checkImageExists = (url) => {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(url);
          img.onerror = () => resolve(null);
          img.src = url;
        });
      };

      const results = await Promise.all(possibleImages.map(checkImageExists));
      const validImages = results.filter(url => url !== null);
      if (validImages.length === 0) validImages.push('/static/img/logo.svg');

      wrapper.innerHTML = validImages.map(imgSrc => `
        <div class="swiper-slide">
          <img src="${imgSrc}" alt="${escapeHTML(car.brand)} ${escapeHTML(car.model)}">
        </div>
      `).join('');

      new Swiper(".mySwiper", {
        loop: validImages.length > 2, 
        pagination: { el: ".swiper-pagination", clickable: true },
        navigation: { el: ".swiper-button-next", el: ".swiper-button-prev" },
      });
    }

    document.getElementById('car-content').style.display = 'block';
    document.getElementById('btn-contact').href = `contact-seller.html?car_id=${car.id}`;
    
    // История
    try {
      const historyKey = 'carshop_history';
      let history = JSON.parse(localStorage.getItem(historyKey) || '[]');
      history = history.filter(item => item.id !== car.id);
      history.unshift({ id: car.id, brand: car.brand, model: car.model, price: car.price, image_url: car.image_url, year: car.year });
      history = history.slice(0, 10);
      localStorage.setItem(historyKey, JSON.stringify(history));
    } catch (e) { console.error('Ошибка истории', e); }

    // Кнопка Сравнения
    const btnFav = document.getElementById('btn-favorite');
    let isFavorite = false;

    async function updateHeaderCounter() {
      try {
        const favRes = await fetch('/api/favorites');
        if (favRes.ok) {
          const favs = await favRes.json();
          const counter = document.getElementById('compare-count');
          const link = document.getElementById('compare-link');
          if (counter && link) {
            if (favs.length > 0) {
              link.style.visibility = 'visible';
              counter.textContent = favs.length;
            } else {
              link.style.visibility = 'hidden';
            }
          }
        }
      } catch (e) {}
    }

    try {
      const favRes = await fetch('/api/favorites');
      if (favRes.ok) {
        const favs = await favRes.json();
        isFavorite = favs.some(f => f.id === car.id);
        if (isFavorite) {
          btnFav.textContent = 'Убрать из сравнения';
          btnFav.classList.add('btn--ghost');
        } else {
          btnFav.textContent = 'Добавить к сравнению';
          btnFav.classList.remove('btn--ghost');
        }
      }
    } catch (e) {}

    await updateHeaderCounter();

    btnFav.addEventListener('click', async () => {
      const method = isFavorite ? 'DELETE' : 'POST';
      const url = isFavorite ? `/api/favorites/${car.id}` : '/api/favorites';
      const fetchOptions = { method };
      if (!isFavorite) {
        fetchOptions.headers = { 'Content-Type': 'application/json' };
        fetchOptions.body = JSON.stringify({ car_id: car.id });
      }

      const actionRes = await fetch(url, fetchOptions);

      if (actionRes.ok) {
        isFavorite = !isFavorite;
        if (isFavorite) {
          btnFav.textContent = 'Убрать из сравнения';
          btnFav.classList.add('btn--ghost');
        } else {
          btnFav.textContent = 'Добавить к сравнению';
          btnFav.classList.remove('btn--ghost');
        }
        await updateHeaderCounter();
      } else if (actionRes.status === 401) {
        document.getElementById('auth-modal').classList.remove('hidden');
      } else if (actionRes.status === 400) {
        const err = await actionRes.json();
        alert(err.detail || 'Ошибка');
      } else {
        alert('Произошла ошибка. Попробуйте позже.');
      }
    });

  } catch (e) {
    console.error('Критическая ошибка:', e);
    document.getElementById('car-title').textContent = 'Автомобиль не найден';
  }
});