import { applyAccentTheme } from './lib/accent';
import { applySeasonPreference, getSeasonMeta, type SeasonPreference } from './lib/seasons';

function initCommandPalette(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-cmd-palette]');
  if (!dialog) return;

  const input = dialog.querySelector<HTMLInputElement>('[data-cmd-input]');
  const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-cmd-close]');
  const groups = Array.from(dialog.querySelectorAll<HTMLElement>('[data-cmd-group]'));
  const items = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-cmd-item]'));
  const emptyEl = dialog.querySelector<HTMLElement>('[data-cmd-empty]');
  const statusEl = dialog.querySelector<HTMLElement>('[data-cmd-status]');
  const triggers = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-open-cmd]'));

  let activeIndex = 0;

  function visibleItems(): HTMLButtonElement[] {
    return items.filter((item) => !item.hidden);
  }

  function setActive(index: number): void {
    const visible = visibleItems();
    if (visible.length === 0) {
      activeIndex = -1;
      items.forEach((it) => it.setAttribute('aria-selected', 'false'));
      return;
    }

    activeIndex = ((index % visible.length) + visible.length) % visible.length;
    items.forEach((it) => it.setAttribute('aria-selected', 'false'));
    const current = visible[activeIndex];
    if (current) {
      current.setAttribute('aria-selected', 'true');
      current.scrollIntoView({ block: 'nearest' });
    }
  }

  function filterItems(rawQuery: string): void {
    const query = rawQuery.trim().toLowerCase();
    const tokens = query ? query.split(/\s+/) : [];

    items.forEach((item) => {
      const hay = item.dataset.cmdSearch ?? '';
      const matched = tokens.every((t) => hay.includes(t));
      item.hidden = !matched;
    });

    groups.forEach((group) => {
      const hasVisible = Boolean(group.querySelector('[data-cmd-item]:not([hidden])'));
      group.hidden = !hasVisible;
    });

    const visible = visibleItems();
    if (emptyEl) emptyEl.hidden = visible.length > 0;
    setActive(0);
  }

  function openPalette(): void {
    if (dialog!.open) return;
    if (statusEl) statusEl.textContent = '';
    if (input) input.value = '';
    filterItems('');
    dialog!.showModal();
    requestAnimationFrame(() => input?.focus());
  }

  function closePalette(): void {
    if (dialog!.open) dialog!.close();
  }

  async function executeItem(item: HTMLButtonElement): Promise<void> {
    const kind = item.dataset.cmdKind;
    const target = item.dataset.cmdTarget ?? '';
    const glow = item.dataset.cmdGlow ?? '';

    if (kind === 'link') {
      closePalette();
      if (target.startsWith('/#') && (window.location.pathname === '/' || window.location.pathname === '/index.html')) {
        const el = document.getElementById(target.slice(2));
        el?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      } else {
        window.location.href = target;
      }
      return;
    }

    if (kind === 'external') {
      closePalette();
      window.open(target, '_blank', 'noopener,noreferrer');
      return;
    }

    if (kind === 'copy') {
      try {
        await navigator.clipboard.writeText(target);
        if (statusEl) statusEl.textContent = `Copied ${target}`;
        window.setTimeout(closePalette, 550);
      } catch {
        if (statusEl) statusEl.textContent = 'Copy failed';
      }
      return;
    }

    if (kind === 'gate') {
      closePalette();
      const gateBtn = document.querySelector<HTMLButtonElement>('[data-summon-gatekeeper]');
      gateBtn?.click();
      return;
    }

    if (kind === 'accent') {
      applyAccentTheme(target, glow, true);
      if (statusEl) {
        statusEl.textContent = `Switched to ${item.querySelector('.cmd-palette__item-label')?.textContent ?? target}`;
      }
      window.setTimeout(closePalette, 360);
      return;
    }

    if (kind === 'season') {
      const resolved = applySeasonPreference(target as SeasonPreference, true);
      const meta = getSeasonMeta(resolved);
      if (statusEl) {
        statusEl.textContent = target === 'auto' ? `Auto calendar: ${meta.label}` : `Theme: ${meta.label}`;
      }
      window.setTimeout(closePalette, 360);
    }
  }

  triggers.forEach((btn) => btn.addEventListener('click', openPalette));
  closeBtn?.addEventListener('click', closePalette);

  // Global Ctrl+K / Cmd+K shortcut
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) {
        closePalette();
      } else {
        openPalette();
      }
    }
  });

  input?.addEventListener('input', () => {
    filterItems(input.value);
  });

  dialog.addEventListener('keydown', (e) => {
    const visible = visibleItems();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(activeIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(activeIndex - 1);
    } else if (e.key === 'Enter') {
      const target = visible[activeIndex];
      if (target) {
        e.preventDefault();
        void executeItem(target);
      }
    }
  });

  items.forEach((item) => {
    item.addEventListener('pointermove', () => {
      const idx = visibleItems().indexOf(item);
      if (idx >= 0 && idx !== activeIndex) setActive(idx);
    });
    item.addEventListener('click', () => {
      void executeItem(item);
    });
  });

  // Safari / older-browser fallback for closedby="any" light dismiss
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e: PointerEvent): boolean => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e)) closePalette();
    });
  }
}

initCommandPalette();
