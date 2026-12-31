function initTechArsenal(): void {
  const root = document.querySelector<HTMLElement>('[data-arsenal]');
  if (!root) return;

  const filters = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-arsenal-filter]'));
  const groups = Array.from(root.querySelectorAll<HTMLElement>('[data-arsenal-group]'));
  const countEl = root.querySelector<HTMLElement>('[data-arsenal-count]');

  function applyFilter(category: string): void {
    let visibleCount = 0;

    filters.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.arsenalFilter === category ? 'true' : 'false');
    });

    groups.forEach((group) => {
      const match = category === 'all' || group.dataset.arsenalGroup === category;
      group.hidden = !match;
      if (match) {
        visibleCount += group.querySelectorAll('[data-arsenal-item]').length;
      }
    });

    if (countEl) {
      countEl.textContent = `${visibleCount} equipped`;
    }
  }

  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const category = btn.dataset.arsenalFilter ?? 'all';
      applyFilter(category);
    });
  });
}

initTechArsenal();
