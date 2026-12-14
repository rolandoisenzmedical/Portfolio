(() => {
  const preferenceKey = 'portfolio-theme';
  const root = document.documentElement;

  try {
    const savedTheme = localStorage.getItem(preferenceKey);
    if (savedTheme === 'light' || savedTheme === 'dark') root.dataset.theme = savedTheme;
  } catch {
    // The switch still works when storage is unavailable.
  }

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.theme-toggle');
    const browserColor = document.querySelector('meta[name="theme-color"]');

    function updateTheme(theme) {
      root.dataset.theme = theme;
      button.setAttribute('aria-pressed', String(theme === 'light'));
      browserColor.content = getComputedStyle(root).getPropertyValue('--paper').trim();
    }

    updateTheme(root.dataset.theme ?? 'dark');
    button.hidden = false;

    button.addEventListener('click', () => {
      const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      updateTheme(theme);
      try {
        localStorage.setItem(preferenceKey, theme);
      } catch {
        // Keep the current page usable without persistence.
      }
    });
  });
})();
