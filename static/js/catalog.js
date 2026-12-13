let favoriteIds = [];
let currentPage = 1;
const itemsPerPage = 12;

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

  await refreshFavorites();
  await fillFilterOptions();
  
  // Загружаем первую страницу
  applyFiltersFromURL();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    currentPage = 1; // Сбрасываем на первую страницу при новых фильтрах
    applyFilters();
  });
  
  form.addEventListener('reset', () => {
    window.history.pushState({}, '', window.location.pathname);
    currentPage = 1;
    setTimeout(() => fetchCars(), 10);
  });

  // Пагинация
  document.getElementById('btn-prev').addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage--;
      fetchCars(); // Загружаем предыдущую страницу
    }
  });

  document.getElementById('btn-next').addEventListener('click', () => {
    currentPage++;
    fetchCars(); // Загружаем следующую страницу
  });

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
    // Для заполнения фильтров нам нужны все уникальные значения.
    // Так как мы не хотим грузить все машины, сделаем простой запрос без фильтров, 
    // чтобы получить уникальные значения (в реальном проекте для этого делают отдельный API).
    try {
      const res = await fetch('/api/cars?limit=100'); // Загружаем больше данных только для фильтров
      const data = await res.json();
      const cars = data.cars;
      
      const brands = [...new Set(cars.map(c => c.brand))].sort();
      const bodies = [...new Set(cars.map(c => c.body))].sort();
      const transmissions = [...new Set(cars.map(c => c.transmission))].sort();
      const drives = [...new Set(cars.map(c => c.drive))].sort();
      
      const addOptions = (id, values) => {
        const el = document.getElementById(id);
        if (el) values.forEach(v => el.insertAdjacentHTML('beforeend', `<option value="${escapeHTML(v)}">${escapeHTML(v)}</option>`));
      };

      addOptions('filter-brand', brands);
      addOptions('filter-body', bodies);
      addOptions('filter-transmission', transmissions);
      addOptions('filter-drive', drives);
    } catch(e) { console.error('Ошибка загрузки фильтров', e); }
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
    // Проверка диапазонов
    const ranges = [
      { min: document.getElementById('filter-price-min').value, max: document.getElementById('filter-price-max').value, name: 'Цена' },
      // ... остальные диапазоны ...
    ];
    for (const r of ranges) {
      if (r.min && r.max && Number(r.min) > Number(r.max)) {
        alert(`Ошибка в фильтре "${r.name}": значение "От" не может быть больше "До".`);
        return;
      }
    }
    fetchCars(); // Загружаем данные с сервера с учетом фильтров
  }

  async function fetchCars() {
    const f = {
      search: document.getElementById('filter-search')?.value || '',
      brand: document.getElementById('filter-brand').value,
      // ... остальные поля ...
      sort: document.getElementById('filter-sort').value,
    };

    // Собираем параметры для URL
    const params = new URLSearchParams();
    params.set('page', currentPage);
    params.set('limit', itemsPerPage);
    if (f.search) params.set('search', f.search);
    if (f.brand) params.set('brand', f.brand);
    // ... добавляем все остальные поля ...
    params.set('sort', f.sort);

    // Обновляем URL
    const newUrl = window.location.pathname + '?' + params.toString();
    window.history.pushState({}, '', newUrl);

    // Запрос к API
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
      document.getElementById('empty-notice').classList.remove('hidden');
      return;
    }
    document.getElementById('empty-notice').classList.add('hidden');
    
    grid.innerHTML = cars.map(car => { /* ... */ }).join('');
  }

});