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

    // 1. Заполняем основные данные (текст)
    document.getElementById('car-title').textContent = `${car.brand} ${car.model} ${car.year}`;
    
    // Убедимся, что цена заполняется (если на странице есть элемент с id="car-price")
    const priceEl = document.getElementById('car-price');
    if (priceEl) {
      priceEl.textContent = `${car.price.toLocaleString('ru-RU')} ₽`;
    }
    
    // 2. Заполняем характеристики
    document.getElementById('car-specs').innerHTML = `
      <li><span>Марка</span> <strong>${car.brand}</strong></li>
      <li><span>Модель</span> <strong>${car.model}</strong></li>
      <li><span>Год выпуска</span> <strong>${car.year}</strong></li>
      <li><span>Тип кузова</span> <strong>${car.body}</strong></li>
      <li><span>Двигатель</span> <strong>${car.engine}</strong></li>
      <li><span>Мощность</span> <strong>${car.power} л.с.</strong></li>
      <li><span>Коробка передач</span> <strong>${car.transmission}</strong></li>
      <li><span>Привод</span> <strong>${car.drive}</strong></li>
      <li><span>Пробег</span> <strong>${car.mileage.toLocaleString('ru-RU')} км</strong></li>
    `;

    // 3. Заполняем описание (если есть элемент)
    const descEl = document.getElementById('car-description-text');
    if (descEl) {
      descEl.textContent = car.description;
    }

    // 4. Генерируем карусель (асинхронно проверяем наличие фото)
    const wrapper = document.getElementById('swiper-wrapper');
    if (wrapper) {
      const MAX_PHOTOS = 10;
      const pathParts = car.image_url.split('.');
      const baseName = pathParts[0];
      const extension = pathParts[1];
      
      // Массив с путями (главное фото + потенциальные дополнительные)
      const possibleImages = [`/static/${car.image_url}`];
      for (let i = 2; i <= MAX_PHOTOS; i++) {
        possibleImages.push(`/static/${baseName}-${i}.${extension}`);
      }

      // Асинхронная функция проверки существования файла
      const checkImageExists = (url) => {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(url);   // Файл есть
          img.onerror = () => resolve(null); // Файла нет (браузер не пишет 404 в консоль при таком подходе)
          img.src = url;
        });
      };

      // Проверяем все картинки параллельно
      const results = await Promise.all(possibleImages.map(checkImageExists));
      
      // Оставляем только существующие
      const validImages = results.filter(url => url !== null);

      // Если вообще ничего не нашлось, ставим заглушку
      if (validImages.length === 0) {
        validImages.push('/static/img/logo.svg');
      }

      // Рисуем слайды
      wrapper.innerHTML = validImages.map(imgSrc => `
        <div class="swiper-slide">
          <img src="${imgSrc}" alt="${car.brand} ${car.model}">
        </div>
      `).join('');

      // Инициализируем Swiper
      new Swiper(".mySwiper", {
        loop: validImages.length > 2, // Циклим только если фото больше 2
        pagination: { 
          el: ".swiper-pagination", 
          clickable: true 
        },
        navigation: { 
          nextEl: ".swiper-button-next", 
          prevEl: ".swiper-button-prev" 
        },
      });
    }

    // 5. Показываем контент
    document.getElementById('car-content').style.display = 'block';
    document.getElementById('btn-contact').href = `contact-seller.html?car_id=${car.id}`;
    
    // 6. Сохранение в историю
    try {
      const historyKey = 'carshop_history';
      let history = JSON.parse(localStorage.getItem(historyKey) || '[]');
      history = history.filter(item => item.id !== car.id);
      history.unshift({ id: car.id, brand: car.brand, model: car.model, price: car.price, image_url: car.image_url, year: car.year });
      history = history.slice(0, 10);
      localStorage.setItem(historyKey, JSON.stringify(history));
    } catch (e) { console.error('Ошибка истории', e); }

    // 7. Логика кнопки "В сравнение"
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
        // Вместо перехода на login.html (которого больше нет), открываем модалку
        const modal = document.getElementById('auth-modal');
        if (modal) modal.classList.remove('hidden');
      } else {
        alert('Произошла ошибка. Попробуйте позже.');
      }
    });

  } catch (e) {
    console.error('Критическая ошибка:', e);
    document.getElementById('car-title').textContent = 'Автомобиль не найден';
  }
});