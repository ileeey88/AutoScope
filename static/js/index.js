document.addEventListener('DOMContentLoaded', async () => {
  const grid = document.getElementById('featured-grid');
  if (!grid) return;

  try {
    // Запрашиваем 4 машины для главной страницы
    const res = await fetch('/api/cars?limit=4');
    if (!res.ok) throw new Error('Ошибка сервера');
    
    const data = await res.json();
    
    // ВАЖНО: теперь сервер возвращает объект {cars: [...], total: ...}
    // Берем массив из поля cars
    const featured = data.cars || [];

    grid.innerHTML = featured.map(car => `
      <article class="card">
        <a class="card__link" href="car.html?id=${car.id}">
          <div class="card__media">
            <img src="/static/${escapeHTML(car.image_url)}" alt="${escapeHTML(car.brand)} ${escapeHTML(car.model)}">
          </div>
        </a>
        <div class="card__body">
          <h3><a class="card__link" href="car.html?id=${car.id}">${escapeHTML(car.brand)} ${escapeHTML(car.model)}</a></h3>
          <p>${escapeHTML(car.engine)}, ${escapeHTML(car.transmission)}, ${car.power} л.с.</p>
          <p class="card__price">${car.price.toLocaleString('ru-RU')} ₽</p>
        </div>
      </article>
    `).join('');
  } catch (e) {
    console.error('Ошибка загрузки популярных моделей:', e);
    grid.innerHTML = '<p>Не удалось загрузить автомобили</p>';
  }
});