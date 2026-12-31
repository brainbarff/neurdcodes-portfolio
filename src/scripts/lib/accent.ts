export const ACCENT_STORAGE_KEY = 'neurdcodes-accent';

export function applyAccentTheme(hex: string, glow?: string, persist = true): void {
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--accent-signal', hex);
  rootStyle.setProperty('--accent-crimson', hex);
  rootStyle.setProperty('--accent-violet', hex);
  if (glow) rootStyle.setProperty('--hero-glow', glow);

  if (persist) {
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, hex);
    } catch {
      /* ignore */
    }
  }

  document.querySelectorAll<HTMLButtonElement>('#accent-preview-bar button[data-accent]').forEach((b) => {
    const isActive = b.getAttribute('data-accent') === hex;
    b.toggleAttribute('data-active', isActive);
    b.setAttribute('aria-pressed', String(isActive));
  });

  const dot = document.querySelector<HTMLElement>('[data-accent-dot]');
  if (dot) dot.style.background = hex;
}
