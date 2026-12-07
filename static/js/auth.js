document.addEventListener('DOMContentLoaded', () => {
  const navLogin = document.getElementById('nav-login');
  const modal = document.getElementById('auth-modal');
  const closeBtn = document.getElementById('close-modal');
  
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const formLogin = document.getElementById('form-login');
  const formRegister = document.getElementById('form-register');

  function showError(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  fetch('/api/me')
    .then(res => {
      if (res.ok) {
        if (navLogin) {
          navLogin.textContent = 'Профиль';
          navLogin.href = 'profile.html';
        }
      } else {
        if (window.location.pathname.includes('profile.html')) {
          window.location.href = 'index.html';
        }
      }
    })
    .catch(() => {});

  fetch('/api/favorites')
    .then(res => {
      if (res.ok) return res.json();
      return [];
    })
    .then(favorites => {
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
    })
    .catch(() => {});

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
          window.location.reload();
        } else {
          const err = await res.json();
          showError('login-error', typeof err.detail === 'string' ? err.detail : 'Неверный email или пароль');
        }
      } catch (e) {
        showError('login-error', 'Ошибка соединения с сервером');
      }
    });
  }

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
});