type DensityKey = 'sparse' | 'balanced' | 'dense';
type RampKey = 'fine' | 'contour' | 'minimal';

const DENSITIES: Record<DensityKey, { cols: number; rows: number; label: string }> = {
  sparse: { cols: 40, rows: 13, label: 'Sparse' },
  balanced: { cols: 56, rows: 16, label: 'Balanced' },
  dense: { cols: 70, rows: 19, label: 'Dense' },
};

const RAMPS: Record<RampKey, { chars: string; label: string }> = {
  fine: { chars: ' .:-=+*#%@', label: 'Fine' },
  contour: { chars: ' .·~≈≡░▒▓', label: 'Contour' },
  minimal: { chars: '  .·:+*', label: 'Minimal' },
};

const FRAME_INTERVAL_MS = 48; // Calm ~21 fps editorial cadence

function initAsciiField(): void {
  const root = document.querySelector<HTMLElement>('[data-ascii-study]');
  if (!root) return;

  const screen = root.querySelector<HTMLElement>('[data-ascii-screen]');
  const output = root.querySelector<HTMLPreElement>('[data-ascii-output]');
  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-ascii-toggle]');
  const stepBtn = root.querySelector<HTMLButtonElement>('[data-ascii-step]');
  const statusEl = root.querySelector<HTMLElement>('[data-ascii-status]');
  const densityBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-ascii-density]'));
  const rampBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-ascii-ramp]'));

  if (!screen || !output || !toggleBtn || !stepBtn) return;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let density: DensityKey = 'balanced';
  let ramp: RampKey = 'fine';
  let phase = 1.4;
  let running = !reducedMotionQuery.matches;
  let inView = true;
  let rafId: number | null = null;
  let lastTick = 0;

  // Gentle decaying ripple from pointer hover
  let rippleX = 0;
  let rippleY = 0;
  let rippleStrength = 0;

  function effectiveCols(): number {
    const target = DENSITIES[density].cols;
    const width = screen?.clientWidth ?? 640;
    const maxFitting = Math.max(26, Math.floor((width - 32) / 9.2));
    return Math.min(target, maxFitting);
  }

  function updateStatus(): void {
    toggleBtn!.textContent = running ? 'Pause' : 'Play';
    if (statusEl) {
      const stateWord = running ? 'running' : 'paused';
      statusEl.textContent = `State: ${stateWord} · ${DENSITIES[density].label} · ${RAMPS[ramp].label}`;
    }
  }

  function renderFrame(): void {
    const cols = effectiveCols();
    const rows = DENSITIES[density].rows;
    const chars = RAMPS[ramp].chars;
    const maxIdx = chars.length - 1;
    const lines: string[] = new Array(rows);

    for (let y = 0; y < rows; y++) {
      let line = '';
      const ny = (y / rows) * 2 - 1;
      for (let x = 0; x < cols; x++) {
        const nx = (x / cols) * 2 - 1;
        const w1 = Math.sin(nx * 4.2 + phase * 0.9 + Math.cos(ny * 2.4 - phase * 0.4));
        const w2 = Math.cos(ny * 5.0 - phase * 0.7 + nx * 1.8);
        const radial = Math.sin(Math.hypot(nx * 1.35, ny * 0.95) * 6.0 - phase * 1.1);

        let ripple = 0;
        if (rippleStrength > 0.01) {
          const dist = Math.hypot((nx - rippleX) * 1.4, ny - rippleY);
          ripple = Math.sin(dist * 14 - phase * 3.2) * Math.exp(-dist * 3.0) * rippleStrength;
        }

        const combined = (w1 * 0.45 + w2 * 0.3 + radial * 0.25 + ripple * 0.55 + 1) * 0.5;
        const clamped = Math.max(0, Math.min(1, combined));
        const idx = Math.min(maxIdx, Math.floor(clamped * chars.length));
        line += chars[idx];
      }
      lines[y] = line;
    }

    output!.textContent = lines.join('\n');
  }

  function stopLoop(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function loop(now: number): void {
    if (!running || !inView || document.hidden) {
      rafId = null;
      return;
    }

    if (now - lastTick >= FRAME_INTERVAL_MS) {
      lastTick = now;
      phase += 0.045;
      rippleStrength *= 0.94;
      renderFrame();
    }

    rafId = requestAnimationFrame(loop);
  }

  function startLoopIfActive(): void {
    if (running && inView && !document.hidden && rafId === null) {
      lastTick = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  toggleBtn.addEventListener('click', () => {
    running = !running;
    updateStatus();
    if (running) {
      startLoopIfActive();
    } else {
      stopLoop();
    }
  });

  stepBtn.addEventListener('click', () => {
    phase += 0.28;
    rippleStrength *= 0.85;
    renderFrame();
  });

  densityBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.asciiDensity as DensityKey | undefined;
      if (!next || !(next in DENSITIES)) return;
      density = next;
      densityBtns.forEach((b) =>
        b.setAttribute('aria-pressed', b.dataset.asciiDensity === density ? 'true' : 'false')
      );
      updateStatus();
      renderFrame();
    });
  });

  rampBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.asciiRamp as RampKey | undefined;
      if (!next || !(next in RAMPS)) return;
      ramp = next;
      rampBtns.forEach((b) =>
        b.setAttribute('aria-pressed', b.dataset.asciiRamp === ramp ? 'true' : 'false')
      );
      updateStatus();
      renderFrame();
    });
  });

  screen.addEventListener('pointermove', (event) => {
    const rect = screen.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    rippleX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    rippleY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    rippleStrength = 0.85;
    if (!running) {
      renderFrame();
    }
  });

  const observer = new IntersectionObserver(
    (entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      if (inView) {
        startLoopIfActive();
      } else {
        stopLoop();
      }
    },
    { threshold: 0.05 }
  );
  observer.observe(root);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoopIfActive();
    }
  });

  reducedMotionQuery.addEventListener('change', (event) => {
    if (event.matches) {
      running = false;
      stopLoop();
      updateStatus();
    }
  });

  window.addEventListener('resize', () => renderFrame(), { passive: true });

  updateStatus();
  renderFrame();
  startLoopIfActive();
}

initAsciiField();
