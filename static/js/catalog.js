let favoriteIds = [];
let currentPage = 1;
const itemsPerPage = 12; // Показываем по 12 машин

document.addEventListener('DOMContentLoaded', async () => {
  const form = document.getElementById('filters-form');
  const grid = document.getElementById('catalog-grid');
  const emptyNotice = document.getElementById('empty-notice');
  const toggleBtn = document.getElementById('toggle-filters');
  const advancedFilters = document.getElementById('advanced-filters');

  if (!form || !grid) return;

  loadExchangeRate();

  if (toggleBtn && advancedFilters) {
    toggleBtn.addEventListener('click', () => {
      advancedFilters.classList.toggle('hidden');
      toggleBtn.textContent = advancedFilters.classList.contains('hidden') ? 'Показать все фильтры ▼' : 'Скрыть фильтры ▲';
    });
  }

  // Загружаем данные для фильтров и избранного, затем каталог
  await refreshFavorites();
  await fillFilterOptions();
  applyFiltersFromURL();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    currentPage = 1; 
    applyFilters();
  });
  
  form.addEventListener('reset', () => {
    window.history.pushState({}, '', window.location.pathname);
    currentPage = 1;
    setTimeout(() => fetchCars(), 10);
  });

  // Пагинация
  document.getElementById('btn-prev')?.addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage--;
      fetchCars(); 
    }
  });

  document.getElementById('btn-next')?.addEventListener('click', () => {
    currentPage++;
    fetchCars(); 
  });

  // --- ФУНКЦИИ ---

  async function loadExchangeRate() {
    const rateElement = document.getElementById('exchange-rate');
    if (!rateElement) return;
    try {
      rateElement.textContent = 'Курс ЦБ: загрузка...';
      const res = await fetch('/api/exchange-rate');
      if (!res.ok) throw new Error('Ошибка сервера');
      const data = await res.json();
      rateElement.textContent = `Курс ЦБ: 1 USD = ${data.usd.toFixed(2)} ₽`;
    } catch (error) {
      rateElement.textContent = 'Не удалось загрузить курс валют';
    }
  }

    async function fillFilterOptions() {
    try {
      const res = await fetch('/api/cars?limit=100');
      if (!res.ok) throw new Error('Ошибка сервера');
      
      const data = await res.json();
      const cars = data.cars || [];
      
      if (cars.length === 0) {
        console.warn('Сервер вернул пустой список машин для фильтров');
        return;
      }

      const brands = [...new Set(cars.map(c => c.brand))].sort();
      const bodies = [...new Set(cars.map(c => c.body))].sort();
      const transmissions = [...new Set(cars.map(c => c.transmission))].sort();
      const drives = [...new Set(cars.map(c => c.drive))].sort();
      
      const addOptions = (id, values) => {
        const el = document.getElementById(id);
        if (el) {
          values.forEach(v => {
            const opt = document.createElement('option');
            opt.value = v;
            opt.textContent = v;
            el.appendChild(opt);
          });
        }
      };

      addOptions('filter-brand', brands);
      addOptions('filter-body', bodies);
      addOptions('filter-transmission', transmissions);
      addOptions('filter-drive', drives);
    } catch(e) { 
      console.error('Ошибка загрузки фильтров', e); 
    }
  }

  function applyFiltersFromURL() {
    const params = new URLSearchParams(window.location.search);
    if (params.has('page')) currentPage = Number(params.get('page'));
    
    if (params.has('search')) document.getElementById('filter-search').value = params.get('search');
    if (params.has('brand')) document.getElementById('filter-brand').value = params.get('brand');
    if (params.has('body')) document.getElementById('filter-body').value = params.get('body');
    if (params.has('transmission')) document.getElementById('filter-transmission').value = params.get('transmission');
    if (params.has('drive')) document.getElementById('filter-drive').value = params.get('drive');
    if (params.has('price_min')) document.getElementById('filter-price-min').value = params.get('price_min');
    if (params.has('price_max')) document.getElementById('filter-price-max').value = params.get('price_max');
    if (params.has('year_min')) document.getElementById('filter-year-min').value = params.get('year_min');
    if (params.has('year_max')) document.getElementById('filter-year-max').value = params.get('year_max');
    if (params.has('mileage_min')) document.getElementById('filter-mileage-min').value = params.get('mileage_min');
    if (params.has('mileage_max')) document.getElementById('filter-mileage-max').value = params.get('mileage_max');
    if (params.has('power_min')) document.getElementById('filter-power-min').value = params.get('power_min');
    if (params.has('power_max')) document.getElementById('filter-power-max').value = params.get('power_max');
    if (params.has('sort')) document.getElementById('filter-sort').value = params.get('sort');

    fetchCars();
  }

  function applyFilters() {
    const ranges = [
      { min: document.getElementById('filter-price-min').value, max: document.getElementById('filter-price-max').value, name: 'Цена' },
      { min: document.getElementById('filter-year-min').value, max: document.getElementById('filter-year-max').value, name: 'Год' },
      { min: document.getElementById('filter-mileage-min').value, max: document.getElementById('filter-mileage-max').value, name: 'Пробег' },
      { min: document.getElementById('filter-power-min').value, max: document.getElementById('filter-power-max').value, name: 'Мощность' }
    ];
    
    for (const r of ranges) {
      if (r.min && r.max && Number(r.min) > Number(r.max)) {
        alert(`Ошибка в фильтре "${r.name}": значение "От" не может быть больше "До".`);
        return;
      }
    }
    fetchCars(); 
  }

  async function fetchCars() {
    const params = new URLSearchParams();
    params.set('page', currentPage);
    params.set('limit', itemsPerPage);
    
    const search = document.getElementById('filter-search')?.value;
    const brand = document.getElementById('filter-brand').value;
    const body = document.getElementById('filter-body').value;
    const transmission = document.getElementById('filter-transmission').value;
    const drive = document.getElementById('filter-drive').value;
    const priceMin = document.getElementById('filter-price-min').value;
    const priceMax = document.getElementById('filter-price-max').value;
    const yearMin = document.getElementById('filter-year-min').value;
    const yearMax = document.getElementById('filter-year-max').value;
    const mileageMin = document.getElementById('filter-mileage-min').value;
    const mileageMax = document.getElementById('filter-mileage-max').value;
    const powerMin = document.getElementById('filter-power-min').value;
    const powerMax = document.getElementById('filter-power-max').value;
    const sort = document.getElementById('filter-sort').value;

    if (search) params.set('search', search);
    if (brand) params.set('brand', brand);
    if (body) params.set('body', body);
    if (transmission) params.set('transmission', transmission);
    if (drive) params.set('drive', drive);
    if (priceMin) params.set('price_min', priceMin);
    if (priceMax) params.set('price_max', priceMax);
    if (yearMin) params.set('year_min', yearMin);
    if (yearMax) params.set('year_max', yearMax);
    if (mileageMin) params.set('mileage_min', mileageMin);
    if (mileageMax) params.set('mileage_max', mileageMax);
    if (powerMin) params.set('power_min', powerMin);
    if (powerMax) params.set('power_max', powerMax);
    if (sort !== 'price-up') params.set('sort', sort);

    const newUrl = window.location.pathname + '?' + params.toString();
    window.history.pushState({}, '', newUrl);

    try {
      const res = await fetch(`/api/cars?${params.toString()}`);
      const data = await res.json();
      
      renderCars(data.cars);
      updatePagination(data.total);
    } catch (e) {
      grid.innerHTML = `<p style="color:red;">Ошибка загрузки: ${e.message}</p>`;
    }
  }

  function updatePagination(total) {
    const pagination = document.getElementById('pagination');
    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');
    const pageInfo = document.getElementById('page-info');
    
    if (!pagination || !btnPrev || !btnNext || !pageInfo) return;

    const totalPages = Math.ceil(total / itemsPerPage);
    
    if (totalPages <= 1) {
      pagination.style.display = 'none';
      return;
    }
    
    pagination.style.display = 'flex';
    pageInfo.textContent = `Страница ${currentPage} из ${totalPages}`;
    
    btnPrev.disabled = currentPage === 1;
    btnNext.disabled = currentPage === totalPages;
  }

  function renderCars(cars) {
    if (cars.length === 0) {
      grid.innerHTML = '';
      if (emptyNotice) emptyNotice.classList.remove('hidden');
      return;
    }
    if (emptyNotice) emptyNotice.classList.add('hidden');

    grid.innerHTML = cars.map(car => {
      const isCompared = favoriteIds.includes(car.id);
      const cardClass = isCompared ? 'card is-compared' : 'card';
      const btnText = isCompared ? 'Убрать из сравнения' : 'В сравнение';
      const btnClass = isCompared ? 'btn btn--ghost btn-small' : 'btn btn-small';

      return `
      <li class="${cardClass}" id="card-${car.id}">
        <a class="card__link" href="car.html?id=${car.id}">
          <div class="card__media">
            <img src="/static/${escapeHTML(car.image_url)}" alt="${escapeHTML(car.brand)} ${escapeHTML(car.model)}">
          </div>
        </a>
        <div class="card__body">
          <h2><a class="card__link" href="car.html?id=${car.id}">${escapeHTML(car.brand)} ${escapeHTML(car.model)}</a></h2>
          <p>${escapeHTML(car.body)} · ${car.year} · ${escapeHTML(car.engine)} · ${car.power} л.с.<br>${car.mileage.toLocaleString('ru-RU')} км</p>
          <p class="card__price">${car.price.toLocaleString('ru-RU')} ₽</p>
          <button class="${btnClass} btn-card-compare" data-id="${car.id}">${btnText}</button>
        </div>
      </li>
    `}).join('');

    document.querySelectorAll('.btn-card-compare').forEach(btn => btn.addEventListener('click', handleCompareClick));
  }

  async function refreshFavorites() {
    try {
      const favRes = await fetch('/api/favorites');
      if (favRes.ok) {
        const favs = await favRes.json();
        favoriteIds = favs.map(f => f.id);
        const counter = document.getElementById('compare-count');
        const link = document.getElementById('compare-link');
        if (counter && link) {
          if (favoriteIds.length > 0) {
            link.style.visibility = 'visible';
            counter.textContent = favoriteIds.length;
          } else {
            link.style.visibility = 'hidden';
          }
        }
      }
    } catch (e) {}
  }

  async function handleCompareClick(e) {
    e.preventDefault();
    const btn = e.currentTarget;
    const carId = Number(btn.dataset.id);
    const isCompared = favoriteIds.includes(carId);

    const method = isCompared ? 'DELETE' : 'POST';
    const url = isCompared ? `/api/favorites/${carId}` : '/api/favorites';
    const fetchOptions = { method };
    if (!isCompared) {
      fetchOptions.headers = { 'Content-Type': 'application/json' };
      fetchOptions.body = JSON.stringify({ car_id: carId });
    }

    const res = await fetch(url, fetchOptions);

    if (res.ok) {
      if (isCompared) {
        favoriteIds = favoriteIds.filter(id => id !== carId);
      } else {
        favoriteIds.push(carId);
      }
      
      const card = document.getElementById(`card-${carId}`);
      if (card && btn) {
        if (isCompared) {
          card.classList.remove('is-compared');
          btn.textContent = 'В сравнение';
          btn.classList.remove('btn--ghost');
        } else {
          card.classList.add('is-compared');
          btn.textContent = 'Убрать из сравнения';
          btn.classList.add('btn--ghost');
        }
      }
      await refreshFavorites();
    } else if (res.status === 401) {
      document.getElementById('auth-modal').classList.remove('hidden');
    } else if (res.status === 400) {
      const err = await res.json();
      alert(err.detail || 'Ошибка при добавлении');
    } else {
      alert('Ошибка при добавлении');
    }
  }
});