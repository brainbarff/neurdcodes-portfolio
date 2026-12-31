interface CheckpointMeta {
  el: HTMLAnchorElement;
  id: string;
  targetScrollY: number;
  pos: number;
  lastBiteMs: number;
}

function initScrollspy(): void {
  const track = document.querySelector<HTMLElement>('[data-scroll-track]');
  const shark = document.querySelector<HTMLElement>('[data-scroll-shark]');
  const checkpointEls = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-checkpoint]'));
  const navList = document.querySelector<HTMLElement>('[data-nav-list]');
  const indicator = document.querySelector<HTMLElement>('[data-nav-indicator]');
  const chapters = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'));
  const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav-chapter]'));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let chompTimer: number | null = null;
  let checkpointMap: CheckpointMeta[] = [];

  const BLOOD_COLORS = ['#ef4444', '#dc2626', '#b91c1c', '#991b1b', '#f87171'];

  function triggerBloodChomp(cp: CheckpointMeta): void {
    const now = performance.now();
    if (now - cp.lastBiteMs < 380) return;
    cp.lastBiteMs = now;

    const burstHost = cp.el.querySelector<HTMLElement>('[data-burst]');
    if (burstHost) {
      burstHost.innerHTML = '';

      // 1. Expanding translucent crimson blood plume
      const cloud = document.createElement('span');
      cloud.className = 'blood-cloud';
      burstHost.appendChild(cloud);

      // 2. Crisp bite shockwave ring
      const ring = document.createElement('span');
      ring.className = 'bite-ring';
      burstHost.appendChild(ring);

      // 3. Organic blood droplet splatter particles
      const count = 16;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const dist = 14 + Math.random() * 26;
        const size = 2.6 + Math.random() * 3.8;
        const dur = 520 + Math.round(Math.random() * 280);
        const color = BLOOD_COLORS[i % BLOOD_COLORS.length]!;

        const p = document.createElement('span');
        p.className = 'blood-particle';
        p.style.setProperty('--px', `${(Math.cos(angle) * dist).toFixed(1)}px`);
        p.style.setProperty('--py', `${(Math.sin(angle) * dist).toFixed(1)}px`);
        p.style.setProperty('--psize', `${size.toFixed(1)}px`);
        p.style.setProperty('--pdur', `${dur}ms`);
        p.style.setProperty('--pcolor', color);
        burstHost.appendChild(p);
      }

      window.setTimeout(() => {
        if (performance.now() - cp.lastBiteMs >= 880) {
          burstHost.innerHTML = '';
        }
      }, 940);
    }

    if (shark) {
      // Restart CSS strike animation cleanly on rapid consecutive bites
      delete shark.dataset.chomp;
      void shark.offsetWidth;
      shark.dataset.chomp = 'true';
      if (chompTimer !== null) window.clearTimeout(chompTimer);
      chompTimer = window.setTimeout(() => {
        delete shark.dataset.chomp;
      }, 340);
    }
  }

  function moveIndicatorTo(target: HTMLElement | null, immediate = false): void {
    if (!indicator || !navList || !target) return;
    const listRect = navList.getBoundingClientRect();
    const linkRect = target.getBoundingClientRect();
    const x = linkRect.left - listRect.left;
    const w = linkRect.width;

    if (immediate) {
      indicator.style.transition = 'none';
      indicator.style.transform = `translate3d(${x}px, 0, 0)`;
      indicator.style.inlineSize = `${w}px`;
      indicator.style.opacity = '1';
      void indicator.offsetWidth;
      indicator.style.transition = '';
    } else {
      indicator.style.transform = `translate3d(${x}px, 0, 0)`;
      indicator.style.inlineSize = `${w}px`;
      indicator.style.opacity = '1';
    }
  }

  // Measure real section scroll coordinates so checkpoints sit at the exact scroll ratio of each section
  function syncCheckpointPositions(): void {
    if (checkpointEls.length === 0) return;

    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const header = document.querySelector<HTMLElement>('.site-header');
    const headerOffset = (header?.offsetHeight ?? 64) + 18;

    const prevMap = new Map(checkpointMap.map((m) => [m.id, m.lastBiteMs]));

    checkpointMap = checkpointEls.map((el, index) => {
      const id = el.dataset.checkpoint ?? '';
      const section = document.getElementById(id);
      let targetScrollY = 0;

      if (index === 0) {
        targetScrollY = 0;
      } else if (index === checkpointEls.length - 1) {
        targetScrollY = maxScroll;
      } else if (section) {
        const rectTop = section.getBoundingClientRect().top + window.scrollY;
        targetScrollY = Math.max(0, Math.min(maxScroll, rectTop - headerOffset));
      } else {
        targetScrollY = (index / Math.max(1, checkpointEls.length - 1)) * maxScroll;
      }

      const pos = Math.max(0, Math.min(1, targetScrollY / maxScroll));
      el.style.setProperty('--cp-pos', pos.toFixed(4));

      return {
        el,
        id,
        targetScrollY,
        pos,
        lastBiteMs: prevMap.get(id) ?? -1000,
      };
    });
  }

  // Click any prey checkpoint -> swim the shark smoothly directly onto that prey & chomp it!
  checkpointEls.forEach((el) => {
    el.addEventListener('click', (event) => {
      const id = el.dataset.checkpoint ?? '';
      const entry = checkpointMap.find((c) => c.id === id);
      if (!entry) return;

      event.preventDefault();
      // If already parked right on this checkpoint, trigger an immediate playful chomp!
      if (Math.abs(window.scrollY - entry.targetScrollY) < 6) {
        entry.el.dataset.eaten = 'true';
        triggerBloodChomp(entry);
        return;
      }

      // Respawn prey right before arrival so the shark visibly chomps it when swimming in
      delete entry.el.dataset.eaten;
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', `#${id}`);
      }
      window.scrollTo({
        top: entry.targetScrollY,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    });
  });

  // Initial nav indicator placement
  const initialActive = document.querySelector<HTMLElement>(
    '.primary-nav__link[aria-current="page"], .primary-nav__link[aria-current="location"]'
  );
  if (initialActive) {
    moveIndicatorTo(initialActive, true);
  }

  let currentId = initialActive?.dataset.navChapter ?? '';
  let targetProgress = 0;
  let smoothProgress = 0;
  let prevSmoothProgress = 0;
  let prevScrollY = window.scrollY;
  let hasInitialized = false;
  let rafId: number | null = null;

  function updateNavHighlight(): void {
    if (chapters.length === 0 || navLinks.length === 0) return;

    const doc = document.documentElement;
    const nearBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 28;
    let nextId = chapters[0]?.dataset.chapter ?? 'home';

    if (nearBottom) {
      nextId = chapters[chapters.length - 1]?.dataset.chapter ?? nextId;
    } else {
      const probeY = window.scrollY + window.innerHeight * 0.32;
      for (const chapter of chapters) {
        if (chapter.offsetTop <= probeY) {
          nextId = chapter.dataset.chapter ?? nextId;
        }
      }
    }

    if (nextId !== currentId) {
      currentId = nextId;
      let activeLink: HTMLAnchorElement | null = null;
      navLinks.forEach((link) => {
        if (link.dataset.navChapter === nextId) {
          link.setAttribute('aria-current', 'location');
          activeLink = link;
        } else {
          link.removeAttribute('aria-current');
        }
      });
      moveIndicatorTo(activeLink);
    }
  }

  function stepSharkFrame(): void {
    rafId = null;

    const diff = targetProgress - smoothProgress;
    if (Math.abs(diff) < 0.00025) {
      smoothProgress = targetProgress;
    } else {
      smoothProgress += diff * 0.22;
    }

    const velocity = Math.abs(smoothProgress - prevSmoothProgress);
    const trackHeight = track?.clientHeight ?? Math.max(120, window.innerHeight - 192);
    const sharkY = smoothProgress * trackHeight;

    document.documentElement.style.setProperty('--shark-progress', smoothProgress.toFixed(4));
    if (shark) {
      shark.style.setProperty('--shark-y', `${sharkY.toFixed(1)}px`);
      // Speed up tail whip when swimming rapidly; glide calmly at rest
      const swimDur = Math.max(0.32, 1.15 - Math.min(1, velocity * 34) * 0.8);
      shark.style.setProperty('--swim-dur', `${swimDur.toFixed(2)}s`);
    }

    // Check shark jaw proximity & collisions against every real checkpoint
    if (checkpointMap.length > 0 && hasInitialized) {
      const movingDown = smoothProgress >= prevSmoothProgress;
      for (const cp of checkpointMap) {
        const dist = Math.abs(smoothProgress - cp.pos);
        const wasEaten = cp.el.dataset.eaten === 'true';

        // Prey panics when shark approaches within ~9% of the rail
        if (!wasEaten && dist < 0.095 && dist > 0.025) {
          cp.el.dataset.near = 'true';
        } else {
          delete cp.el.dataset.near;
        }

        // Did the shark sweep across or arrive right on the prey?
        const crossed =
          (movingDown && prevSmoothProgress < cp.pos && smoothProgress >= cp.pos - 0.015) ||
          (!movingDown && prevSmoothProgress > cp.pos && smoothProgress <= cp.pos + 0.015) ||
          dist <= 0.022;

        if (crossed && !wasEaten) {
          cp.el.dataset.eaten = 'true';
          delete cp.el.dataset.near;
          triggerBloodChomp(cp);
        } else if (wasEaten && dist > 0.16) {
          // Respawn prey cleanly once the shark has swum far away so you can re-hunt it!
          delete cp.el.dataset.eaten;
        }
      }
    }

    prevSmoothProgress = smoothProgress;

    if (Math.abs(targetProgress - smoothProgress) >= 0.00025) {
      rafId = requestAnimationFrame(stepSharkFrame);
    }
  }

  function onScroll(): void {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    targetProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));

    if (shark) {
      const delta = window.scrollY - prevScrollY;
      if (Math.abs(delta) > 1.5) {
        shark.dataset.scrollDir = delta < 0 ? 'up' : 'down';
      }
    }
    prevScrollY = window.scrollY;

    if (!hasInitialized) {
      smoothProgress = targetProgress;
      prevSmoothProgress = targetProgress;
      // Mark whichever checkpoint the page starts directly on (e.g. Home at 0%) as already occupied without blood splatter on load
      for (const cp of checkpointMap) {
        if (Math.abs(smoothProgress - cp.pos) <= 0.03) {
          cp.el.dataset.eaten = 'true';
        }
      }
      hasInitialized = true;
    }

    updateNavHighlight();

    if (rafId === null) {
      rafId = requestAnimationFrame(stepSharkFrame);
    }
  }

  syncCheckpointPositions();
  onScroll();

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener(
    'resize',
    () => {
      syncCheckpointPositions();
      const active = document.querySelector<HTMLElement>(
        '.primary-nav__link[aria-current="page"], .primary-nav__link[aria-current="location"]'
      );
      moveIndicatorTo(active, true);
      onScroll();
    },
    { passive: true }
  );

  // Keep checkpoint positions accurate if page height changes (e.g., filtering Tech Arsenal or switching Education tabs)
  if ('ResizeObserver' in window && document.body) {
    const ro = new ResizeObserver(() => {
      syncCheckpointPositions();
      onScroll();
    });
    ro.observe(document.body);
  }

  document.fonts?.ready.then(() => {
    syncCheckpointPositions();
    const active = document.querySelector<HTMLElement>(
      '.primary-nav__link[aria-current="page"], .primary-nav__link[aria-current="location"]'
    );
    moveIndicatorTo(active, true);
    onScroll();
  });
}

initScrollspy();
