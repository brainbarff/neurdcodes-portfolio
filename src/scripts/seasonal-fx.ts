import {
  applySeasonPreference,
  getSeasonMeta,
  getStoredSeasonPreference,
  resolveAutoSeason,
  type ActiveSeason,
  type SeasonPreference,
} from './lib/seasons';

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  color: string;
  phase: number;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  size: number;
}

function initSeasonalFx(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-season-canvas]');
  const triggerLabel = document.querySelector<HTMLElement>('[data-season-trigger-label]');
  const statusEl = document.querySelector<HTMLElement>('[data-season-status]');
  const pickBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-season-pick]'));

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active: ActiveSeason = applySeasonPreference(getStoredSeasonPreference(), false);

  function syncUi(pref: SeasonPreference, resolved: ActiveSeason): void {
    const meta = getSeasonMeta(resolved);
    if (triggerLabel) {
      triggerLabel.textContent = pref === 'auto' ? `${meta.icon} ${meta.shortLabel}` : `${meta.icon} ${meta.shortLabel}`;
    }
    if (statusEl) {
      const autoNow = getSeasonMeta(resolveAutoSeason());
      statusEl.textContent =
        pref === 'auto'
          ? `Auto · Today in MNL: ${autoNow.label}`
          : `Previewing: ${meta.label} (${meta.dates})`;
    }
    pickBtns.forEach((btn) => {
      const match = btn.dataset.seasonPick === pref;
      btn.toggleAttribute('data-active', match);
      btn.setAttribute('aria-pressed', String(match));
    });
  }

  pickBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextPref = (btn.dataset.seasonPick ?? 'auto') as SeasonPreference;
      active = applySeasonPreference(nextPref, true);
      syncUi(nextPref, active);
    });
  });

  window.addEventListener('neurdcodes:season-change', (ev) => {
    const detail = (ev as CustomEvent<{ active: ActiveSeason; pref: SeasonPreference }>).detail;
    if (!detail) return;
    active = detail.active;
    syncUi(detail.pref, detail.active);
    rebuildParticles();
  });

  syncUi(getStoredSeasonPreference(), active);

  if (!canvas || reducedMotion) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = window.innerWidth;
  let h = window.innerHeight;
  const motes: AmbientMote[] = [];
  const sparks: FireworkSpark[] = [];
  let fireworkTimer = 1.4;

  function resize(): void {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas!.width = Math.round(w * dpr);
    canvas!.height = Math.round(h * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function themePalette(s: ActiveSeason): { count: number; colors: readonly string[]; speedY: number } {
    switch (s) {
      case 'christmas':
        return { count: 28, colors: ['#f8fafc', '#e2e8f0', '#bae6fd'], speedY: 26 };
      case 'winter':
        return { count: 18, colors: ['#e2e8f0', '#cbd5e1', '#93c5fd'], speedY: 18 };
      case 'halloween':
        return { count: 16, colors: ['#fb923c', '#f59e0b', '#e4e4e7'], speedY: -14 };
      case 'cny':
        return { count: 18, colors: ['#f59e0b', '#ef4444', '#fde047'], speedY: -16 };
      case 'new-year':
        return { count: 16, colors: ['#fde047', '#facc15', '#f8fafc'], speedY: -14 };
      case 'birthday':
        return { count: 20, colors: ['#facc15', '#38bdf8', '#f472b6', '#a78bfa'], speedY: 24 };
      case 'valentines':
        return { count: 14, colors: ['#fb7185', '#f43f5e', '#fda4af'], speedY: -16 };
      case 'ph-day':
        return { count: 16, colors: ['#facc15', '#3b82f6', '#ef4444'], speedY: -12 };
      case 'spring':
        return { count: 16, colors: ['#fbcfe8', '#f9a8d4', '#f8fafc'], speedY: 20 };
      case 'summer':
        return { count: 14, colors: ['#fde68a', '#fcd34d', '#bae6fd'], speedY: -10 };
      case 'autumn':
        return { count: 16, colors: ['#f97316', '#d97706', '#b45309', '#f59e0b'], speedY: 22 };
      default:
        return { count: 0, colors: [], speedY: 0 };
    }
  }

  function rebuildParticles(): void {
    motes.length = 0;
    sparks.length = 0;
    const cfg = themePalette(active);
    for (let i = 0; i < cfg.count; i++) {
      motes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 14,
        vy: cfg.speedY * (0.6 + Math.random() * 0.8),
        size: active === 'spring' || active === 'autumn' ? 3.5 + Math.random() * 2.5 : 1.6 + Math.random() * 2.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.6,
        alpha: 0.14 + Math.random() * 0.28,
        color: cfg.colors[i % cfg.colors.length]!,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnFirework(): void {
    const cx = w * (0.14 + Math.random() * 0.72);
    const cy = h * (0.12 + Math.random() * 0.26);
    const palette =
      active === 'birthday'
        ? ['#facc15', '#38bdf8', '#f472b6', '#a78bfa']
        : ['#fde047', '#facc15', '#f8fafc', '#fb923c'];
    const color = palette[Math.floor(Math.random() * palette.length)]!;
    const count = 14;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
      const spd = 28 + Math.random() * 44;
      sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        life: 1,
        size: 1.8 + Math.random() * 1.2,
      });
    }
  }

  resize();
  rebuildParticles();
  window.addEventListener('resize', resize, { passive: true });

  let lastTs = performance.now();

  function frame(ts: number): void {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (document.hidden || active === 'none') {
      ctx!.clearRect(0, 0, w, h);
      requestAnimationFrame(frame);
      return;
    }

    ctx!.clearRect(0, 0, w, h);

    for (const m of motes) {
      m.phase += dt * 1.4;
      m.x += (m.vx + Math.sin(m.phase) * 9) * dt;
      m.y += m.vy * dt;
      m.rot += m.vrot * dt;

      if (m.vy > 0 && m.y > h + 14) {
        m.y = -12;
        m.x = Math.random() * w;
      } else if (m.vy < 0 && m.y < -14) {
        m.y = h + 12;
        m.x = Math.random() * w;
      }
      if (m.x < -16) m.x = w + 14;
      if (m.x > w + 16) m.x = -14;

      ctx!.save();
      ctx!.globalAlpha = m.alpha;
      ctx!.translate(m.x, m.y);
      ctx!.rotate(m.rot);
      ctx!.fillStyle = m.color;

      if (active === 'spring' || active === 'autumn') {
        ctx!.beginPath();
        ctx!.ellipse(0, 0, m.size, m.size * 0.52, 0, 0, Math.PI * 2);
        ctx!.fill();
      } else if (active === 'valentines') {
        const s = m.size * 1.4;
        ctx!.beginPath();
        ctx!.moveTo(0, s * 0.35);
        ctx!.bezierCurveTo(-s, -s * 0.4, -s * 0.5, -s * 1.2, 0, -s * 0.45);
        ctx!.bezierCurveTo(s * 0.5, -s * 1.2, s, -s * 0.4, 0, s * 0.35);
        ctx!.fill();
      } else if (active === 'birthday') {
        ctx!.fillRect(-m.size, -m.size * 0.45, m.size * 2, m.size * 0.9);
      } else {
        ctx!.beginPath();
        ctx!.arc(0, 0, m.size * 0.72, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.restore();
    }

    // Subtle distant starbursts for New Year & Luiz's Birthday
    if (active === 'new-year' || active === 'birthday') {
      fireworkTimer -= dt;
      if (fireworkTimer <= 0) {
        fireworkTimer = 3.2 + Math.random() * 2.8;
        spawnFirework();
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i]!;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.96;
        sp.vy = sp.vy * 0.96 + 18 * dt;
        sp.life -= dt * 0.85;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx!.globalAlpha = sp.life * 0.42;
        ctx!.fillStyle = sp.color;
        ctx!.beginPath();
        ctx!.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

initSeasonalFx();
