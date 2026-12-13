document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('compare-content');
  
  async function loadCompare() {
    try {
      const res = await fetch('/api/favorites');
      
      if (res.status === 401) {
        container.innerHTML = `
          <div style="text-align: center; padding: 2rem;">
            <h2>Требуется вход</h2>
            <p>Пожалуйста, войдите, чтобы увидеть сравнение.</p>
            <button class="btn" onclick="document.getElementById('auth-modal').classList.remove('hidden')">Войти</button>
          </div>
        `;
        return;
      }
      
      if (!res.ok) throw new Error('Ошибка сервера');
      const cars = await res.json();
      
      if (cars.length === 0) {
        container.innerHTML = '<p>Вы пока не добавили ни одного автомобиля. Перейдите в <a href="catalog.html">каталог</a>.</p>';
        return;
      }

      let html = `
        <div class="compare-header">
          <p style="margin:0; font-weight:bold;">Выбрано автомобилей: ${cars.length}</p>
          <button class="btn btn--ghost" id="btn-clear-compare">Очистить всё</button>
        </div>
        <div class="table-scroll">
          <table class="compare-table">
            <thead>
              <tr>
                <th>Характеристика</th>
      `;
      
      cars.forEach(c => {
        html += `
          <th>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
              ${escapeHTML(c.brand)} ${escapeHTML(c.model)}
              <button class="remove-compare-btn" data-id="${c.id}" title="Удалить" style="background:none; border:none; color:white; cursor:pointer; font-size:1.2rem;">&times;</button>
            </div>
          </th>
        `;
      });
      html += `</tr></thead><tbody>`;

      const specs = [
        { label: 'Цена', key: 'price', format: v => v.toLocaleString('ru-RU') + ' ₽' },
        { label: 'Год', key: 'year' },
        { label: 'Кузов', key: 'body' },
        { label: 'Двигатель', key: 'engine' },
        { label: 'Мощность', key: 'power', format: v => v + ' л.с.' },
        { label: 'Коробка', key: 'transmission' },
        { label: 'Привод', key: 'drive' },
        { label: 'Пробег', key: 'mileage', format: v => v.toLocaleString('ru-RU') + ' км' }
      ];

      specs.forEach(spec => {
        html += `<tr><th scope="row">${spec.label}</th>`;
        cars.forEach(c => {
          let val = c[spec.key];
          if (spec.format) val = spec.format(val);
          
          // Экранируем строковые значения
          if (['body', 'engine', 'transmission', 'drive'].includes(spec.key)) {
            val = escapeHTML(val);
          }
          
          html += `<td>${val}</td>`;
        });
        html += '</tr>';
      });
      
      html += '</tbody></table></div>';
      container.innerHTML = html;

      document.getElementById('btn-clear-compare').addEventListener('click', async () => {
        if (!confirm('Удалить все машины из сравнения?')) return;
        await Promise.all(cars.map(car => fetch(`/api/favorites/${car.id}`, { method: 'DELETE' })));
        window.location.reload(); 
      });

      document.querySelectorAll('.remove-compare-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.id;
          await fetch(`/api/favorites/${id}`, { method: 'DELETE' });
          loadCompare(); 
        });
      });

    } catch (e) {
      container.innerHTML = '<p>Ошибка загрузки данных</p>';
    }
  }

  loadCompare();
});