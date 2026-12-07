(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window) || reducedMotion.matches) return;

  const panels = [...document.querySelectorAll(
    '.project, .tech-strip, .about-panel, .certificates, .contact, .project-gallery, .case-section'
  )].filter(panel => panel.getBoundingClientRect().top > window.innerHeight);

  function reveal(panel) {
    panel.classList.remove('reveal-pending');
    observer.unobserve(panel);
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) reveal(entry.target);
    }
  }, { rootMargin: '0px 0px -24px 0px' });

  for (const panel of panels) {
    panel.classList.add('reveal-panel', 'reveal-pending');
    observer.observe(panel);
    panel.addEventListener('focusin', () => reveal(panel), { once: true });
  }

  reducedMotion.addEventListener('change', event => {
    if (event.matches) panels.forEach(reveal);
  });
})();
