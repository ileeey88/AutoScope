(function() {
  // 1. Инициализация темы (сразу, без мигания)
  const savedTheme = localStorage.getItem('theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  
  if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.setAttribute('data-theme', 'light');
  }

  // 2. Создание кнопки и логика клика
  document.addEventListener('DOMContentLoaded', () => {
    const headerRight = document.querySelector('.header-right');
    
    // Если блока нет (например, на странице ошибки) - выходим
    if (!headerRight) return;

    // Если кнопка уже есть (например, вы вставили её вручную) - просто навешиваем клик
    let btn = document.getElementById('theme-toggle');

    if (!btn) {
      // Если нет - создаем
      btn = document.createElement('button');
      btn.id = 'theme-toggle';
      btn.className = 'theme-btn';
      btn.setAttribute('aria-label', 'Переключить тему');
      // Вставляем в конец блока header-right (перед профилем или после него)
      headerRight.appendChild(btn);
    }

    // Устанавливаем правильную иконку
    const currentTheme = document.documentElement.getAttribute('data-theme');
    btn.textContent = currentTheme === 'dark' ? '☀️' : '🌙';

    // Обработчик клика (предварительно удаляем старый, чтобы не было дублей)
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);

    newBtn.addEventListener('click', () => {
      const theme = document.documentElement.getAttribute('data-theme');
      
      if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'light');
        localStorage.setItem('theme', 'light');
        newBtn.textContent = '🌙';
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        newBtn.textContent = '☀️';
      }
    });
  });
})();