const SESSION_KEY = 'neurdcodes-crt-seen';

function initCrtLoader(): void {
  const gate = document.querySelector<HTMLElement>('[data-crt-gate]');
  if (!gate) return;

  let loadedModule: Promise<typeof import('./crt-gate')> | null = null;
  let initialized = false;

  async function ensureLoaded(triggerShatter = false): Promise<void> {
    if (!loadedModule) {
      loadedModule = import('./crt-gate');
    }
    const mod = await loadedModule;
    if (!initialized) {
      initialized = true;
      mod.initCrtGatekeeper();
    }
    if (triggerShatter) {
      mod.summonCrtGatekeeper();
    }
  }

  // Bind summon triggers without eagerly loading the 35KB+ CRT module until requested
  document.querySelectorAll<HTMLButtonElement>('[data-summon-gatekeeper]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (initialized) return; // crt-gate owns the listener once loaded
      e.preventDefault();
      void ensureLoaded(true);
    });
  });

  // Preserve automatic first-visit BIOS intro on home page (respects reduced motion)
  const isHomePage = window.location.pathname === '/' || window.location.pathname === '/index.html';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isHomePage && !reducedMotion) {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      seen = false;
    }
    if (!seen) {
      void ensureLoaded(false);
    }
  }
}

initCrtLoader();
