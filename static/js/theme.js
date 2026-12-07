(function() {
  const savedTheme = localStorage.getItem('theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  
  if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.setAttribute('data-theme', 'light');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const headerRight = document.querySelector('.header-right');
    
    if (!headerRight) return;

    let btn = document.getElementById('theme-toggle');

    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'theme-toggle';
      btn.className = 'theme-btn';
      btn.setAttribute('aria-label', 'Переключить тему');
      headerRight.appendChild(btn);
    }

    const currentTheme = document.documentElement.getAttribute('data-theme');
    btn.textContent = currentTheme === 'dark' ? '☀' : '⏾';

    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);

    newBtn.addEventListener('click', () => {
      const theme = document.documentElement.getAttribute('data-theme');
      
      if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'light');
        localStorage.setItem('theme', 'light');
        newBtn.textContent = '⏾';
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        newBtn.textContent = '☀';
      }
    });
  });
})();