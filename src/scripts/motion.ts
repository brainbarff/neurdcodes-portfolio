function initMotion(): void {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Staggered scroll reveals
  const revealNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (revealNodes.length > 0) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealNodes.forEach((el) => el.setAttribute('data-visible', 'true'));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              (entry.target as HTMLElement).setAttribute('data-visible', 'true');
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
      );
      revealNodes.forEach((el) => observer.observe(el));
    }
  }

  // Subtle pointer-reactive glow on interactive plates (desktop fine pointer only)
  if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
    const plates = document.querySelectorAll<HTMLElement>('.plate');
    plates.forEach((plate) => {
      plate.addEventListener(
        'pointermove',
        (event) => {
          const rect = plate.getBoundingClientRect();
          plate.style.setProperty('--mx', `${event.clientX - rect.left}px`);
          plate.style.setProperty('--my', `${event.clientY - rect.top}px`);
        },
        { passive: true }
      );
    });
  }
}

initMotion();
