document.addEventListener('DOMContentLoaded', () => {
  const navLogin = document.getElementById('nav-login');
  const modal = document.getElementById('auth-modal');
  const closeBtn = document.getElementById('close-modal');
  
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const formLogin = document.getElementById('form-login');
  const formRegister = document.getElementById('form-register');

  // 1. Проверка авторизации (как и раньше)
  fetch('/api/me').then(res => {
    if (res.ok) {
      navLogin.textContent = 'Профиль';
      navLogin.href = 'profile.html';
    }
  }).catch(() => {});

  // 2. Открытие и закрытие модалки
  if (navLogin) {
    navLogin.addEventListener('click', (e) => {
      // Если пользователь не авторизован, открываем модалку вместо перехода на страницу
      if (navLogin.textContent === 'Вход') {
        e.preventDefault();
        modal.classList.remove('hidden');
      }
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
  }
  
  // Закрытие по клику на затемненный фон
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  }

  // 3. Переключение вкладок Вход/Регистрация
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

  // Вспомогательная функция для вывода ошибок
  function showError(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  // 4. Обработка ВХОДА
  if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      showError('login-error', '');
      
      const email = document.getElementById('modal-login-email').value;
      const password = document.getElementById('modal-login-password').value;
      
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      if (res.ok) {
        window.location.reload(); // Перезагружаем страницу, чтобы шапка обновилась
      } else {
        const err = await res.json();
        showError('login-error', typeof err.detail === 'string' ? err.detail : 'Ошибка входа');
      }
    });
  }

  // 5. Обработка РЕГИСТРАЦИИ
  if (formRegister) {
    formRegister.addEventListener('submit', async (e) => {
      e.preventDefault();
      showError('register-error', '');
      
      const name = document.getElementById('modal-reg-name').value;
      const email = document.getElementById('modal-reg-email').value;
      const password = document.getElementById('modal-reg-password').value;
      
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
    });
  }
});