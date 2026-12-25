(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const key = 'portfolio-theme';
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  choice = new URLSearchParams(location.search).get('theme') || choice;
  function render() {
    const theme = ['light','dark'].includes(choice) ? choice : system.matches ? 'dark' : 'light';
    root.dataset.theme = theme;
    document.querySelectorAll('[data-mode]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.mode === theme));
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue('--paper').trim();
  }
  render();
  system.addEventListener('change', render);
  document.addEventListener('DOMContentLoaded', () => {
    render();
    document.querySelector('.mode').hidden = false;
    document.querySelectorAll('[data-mode]').forEach(button => {
      button.addEventListener('click', () => {
        choice = button.dataset.mode;
        try { localStorage.setItem(key, choice); } catch {}
        render();
      });
    });
  });
})();
