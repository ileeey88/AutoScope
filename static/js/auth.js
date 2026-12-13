document.addEventListener('DOMContentLoaded', async () => {
  const navLogin = document.getElementById('nav-login');
  const modal = document.getElementById('auth-modal');
  const closeBtn = document.getElementById('close-modal');
  
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const formLogin = document.getElementById('form-login');
  const formRegister = document.getElementById('form-register');

  // Вспомогательная функция для вывода ошибок
  function showError(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  // 1. Проверка авторизации (Меняем "Вход" на "Профиль")
  try {
    const res = await fetch('/api/me');
    if (res.ok) {
      if (navLogin) {
        navLogin.textContent = 'Профиль';
        navLogin.href = 'profile.html';
      }
    } else {
      // Если пользователь не авторизован и находится на странице профиля — выкидываем на главную
      if (window.location.pathname.includes('profile.html')) {
        window.location.href = 'index.html';
        return;
      }
    }
  } catch (e) {
    console.error('Ошибка проверки авторизации', e);
  }

  // 2. Загрузка счетчика избранного
  try {
    const res = await fetch('/api/favorites');
    if (res.ok) {
      const favorites = await res.json();
      const compareLink = document.getElementById('compare-link');
      const compareCount = document.getElementById('compare-count');
      
      if (compareLink && compareCount) {
        if (favorites.length > 0) {
          compareLink.style.visibility = 'visible';
          compareCount.textContent = favorites.length;
        } else {
          compareLink.style.visibility = 'hidden';
        }
      }
    }
  } catch (e) {}

  // 3. Логика модального окна
  if (navLogin && modal) {
    navLogin.addEventListener('click', (e) => {
      if (navLogin.textContent.trim() === 'Вход') {
        e.preventDefault();
        modal.classList.remove('hidden');
      }
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
  }
  
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  }

  // 4. Переключение вкладок Вход/Регистрация
  if (tabLogin && tabRegister) {
    tabLogin.addEventListener('click', () => {
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      formLogin.classList.remove('hidden');
      formRegister.classList.add('hidden');
    });

    tabRegister.addEventListener('click', () => {
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      formRegister.classList.remove('hidden');
      formLogin.classList.add('hidden');
    });
  }

  // 5. Обработка ВХОДА
  if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      showError('login-error', '');
      
      const email = document.getElementById('modal-login-email').value;
      const password = document.getElementById('modal-login-password').value;
      
      try {
        const res = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        
        if (res.ok) {
          window.location.reload(); // Перезагружаем страницу, чтобы шапка обновилась
        } else {
          const err = await res.json();
          showError('login-error', typeof err.detail === 'string' ? err.detail : 'Неверный email или пароль');
        }
      } catch (e) {
        showError('login-error', 'Ошибка соединения с сервером');
      }
    });
  }

  // 6. Обработка РЕГИСТРАЦИИ
  if (formRegister) {
    formRegister.addEventListener('submit', async (e) => {
      e.preventDefault();
      showError('register-error', '');
      
      const name = document.getElementById('modal-reg-name').value;
      const email = document.getElementById('modal-reg-email').value;
      const password = document.getElementById('modal-reg-password').value;
      
      try {
        const res = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password })
        });
        
        if (res.ok) {
          window.location.reload();
        } else {
          const err = await res.json();
          showError('register-error', typeof err.detail === 'string' ? err.detail : 'Ошибка регистрации');
        }
      } catch (e) {
        showError('register-error', 'Ошибка соединения с сервером');
      }
    });
  }

  // 7. Логика профиля (история, заявки, выход)
  if (window.location.pathname.includes('profile.html')) {
        // Обработка смены пароля
    const changePassForm = document.getElementById('change-password-form');
    if (changePassForm) {
      changePassForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('password-error');
        errEl.textContent = '';
        
        const old_password = document.getElementById('old-password').value;
        const new_password = document.getElementById('new-password').value;
        
        try {
          const res = await fetch('/api/change-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ old_password, new_password })
          });
          
          if (res.ok) {
            alert('Пароль успешно изменен! Пожалуйста, войдите заново.');
            window.location.href = 'index.html'; // Выкидываем на главную (сессия сброшена)
          } else {
            const err = await res.json();
            errEl.textContent = err.detail || 'Ошибка смены пароля';
          }
        } catch (e) {
          errEl.textContent = 'Ошибка соединения с сервером';
        }
      });
    }
    
    // Загрузка заявок
    try {
      const inqRes = await fetch('/api/inquiries/my');
      if (inqRes.ok) {
        const inquiries = await inqRes.json();
        const section = document.getElementById('inquiries-section');
        const list = document.getElementById('inquiries-list');

        if (inquiries.length > 0 && section && list) {
          section.style.display = 'block';
          list.innerHTML = inquiries.map(inq => `
            <li>
              <div class="history-card">
                <img src="/static/${escapeHTML(inq.image_url)}" alt="${escapeHTML(inq.brand)} ${escapeHTML(inq.model)}" class="history-card__img">
                <div class="history-card__body">
                  <h3>Заявка по: ${escapeHTML(inq.brand)} ${escapeHTML(inq.model)} (${inq.year})</h3>
                  <p style="color: var(--color-muted); font-size: 0.9rem; margin-bottom: 5px;">
                    Дата: ${new Date(inq.created_at).toLocaleString('ru-RU')}
                  </p>
                  <p><em>«${escapeHTML(inq.message)}»</em></p>
                </div>
              </div>
            </li>
          `).join('');
        }
      }
    } catch (e) {
      console.error('Ошибка загрузки заявок', e);
    }

    // Выход из аккаунта
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
      btnLogout.addEventListener('click', async () => {
        await fetch('/api/logout', { method: 'POST' });
        localStorage.removeItem('carshop_history'); // Очищаем историю при выходе
        window.location.href = 'index.html';
      });
    }
  }
});