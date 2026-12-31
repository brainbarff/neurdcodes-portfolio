function initEducationTabs(): void {
  const root = document.querySelector<HTMLElement>('[data-edu-tabs]');
  if (!root) return;

  const list = root.querySelector<HTMLElement>('[data-edu-tablist]');
  const indicator = root.querySelector<HTMLElement>('[data-edu-indicator]');
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-edu-tab]'));
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-edu-panel]'));
  if (!list || tabs.length === 0) return;

  function moveIndicator(tab: HTMLButtonElement, immediate = false): void {
    if (!indicator || !list) return;
    const isHorizontal = window.matchMedia('(width < 44rem)').matches;
    const listRect = list.getBoundingClientRect();
    const tabRect = tab.getBoundingClientRect();

    if (immediate) indicator.style.transition = 'none';

    if (isHorizontal) {
      indicator.style.transform = `translate3d(${tabRect.left - listRect.left}px, 0, 0)`;
      indicator.style.inlineSize = `${tabRect.width}px`;
      indicator.style.blockSize = '2px';
    } else {
      indicator.style.transform = `translate3d(0, ${tabRect.top - listRect.top}px, 0)`;
      indicator.style.inlineSize = '2px';
      indicator.style.blockSize = `${tabRect.height}px`;
    }

    if (immediate) {
      void indicator.offsetWidth;
      indicator.style.transition = '';
    }
  }

  let activeIndex = 0;

  function activate(index: number, focus = false): void {
    activeIndex = (index + tabs.length) % tabs.length;
    const activeTab = tabs[activeIndex];
    if (!activeTab) return;

    const activeId = activeTab.dataset.eduTab;
    tabs.forEach((tab, idx) => {
      const selected = idx === activeIndex;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.tabIndex = selected ? 0 : -1;
    });

    panels.forEach((panel) => {
      panel.hidden = panel.dataset.eduPanel !== activeId;
    });

    moveIndicator(activeTab);
    if (focus) activeTab.focus();
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activate(idx, false));
    tab.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        activate(idx + 1, true);
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault();
        activate(idx - 1, true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        activate(0, true);
      } else if (event.key === 'End') {
        event.preventDefault();
        activate(tabs.length - 1, true);
      }
    });
  });

  window.addEventListener(
    'resize',
    () => {
      const current = tabs[activeIndex];
      if (current) moveIndicator(current, true);
    },
    { passive: true }
  );

  if (tabs[0]) moveIndicator(tabs[0], true);
  document.fonts?.ready.then(() => {
    const current = tabs[activeIndex];
    if (current) moveIndicator(current, true);
  });
}

initEducationTabs();
