type PreyKind = 'fish' | 'ray' | 'squid' | 'angler';

interface PreyEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: PreyKind;
  radius: number;
  points: number;
  phase: number;
}

interface MineEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rot: number;
}

interface BloodParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface BloodCloud {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
}

interface PopText {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

function initHammerheadGame(): void {
  const root = document.querySelector<HTMLElement>('[data-hunt-game]');
  if (!root) return;

  const canvas = root.querySelector<HTMLCanvasElement>('[data-hunt-canvas]');
  const overlay = root.querySelector<HTMLElement>('[data-hunt-overlay]');
  const eyebrowEl = root.querySelector<HTMLElement>('[data-hunt-eyebrow]');
  const titleEl = root.querySelector<HTMLElement>('[data-hunt-title]');
  const descEl = root.querySelector<HTMLElement>('[data-hunt-desc]');
  const startBtn = root.querySelector<HTMLButtonElement>('[data-hunt-start]');
  const restartBtn = root.querySelector<HTMLButtonElement>('[data-hunt-restart]');
  const muteBtn = root.querySelector<HTMLButtonElement>('[data-hunt-mute]');
  const scoreEl = root.querySelector<HTMLElement>('[data-hunt-score]');
  const depthEl = root.querySelector<HTMLElement>('[data-hunt-depth]');
  const bestEl = root.querySelector<HTMLElement>('[data-hunt-best]');
  const livesEl = root.querySelector<HTMLElement>('[data-hunt-lives]');

  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = 640;
  const H = 340;
  const BEST_KEY = 'neurdcodes-hunt-best';

  let bestScore = 0;
  try {
    bestScore = Number.parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
  } catch {
    bestScore = 0;
  }
  if (bestEl) bestEl.textContent = String(bestScore);

  let muted = false;
  let audioCtx: AudioContext | null = null;

  function playSfx(type: 'bite' | 'dash' | 'hit' | 'over'): void {
    if (muted) return;
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtx && AudioCtor) audioCtx = new AudioCtor();
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') void audioCtx.resume();

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'bite') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (type === 'dash') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.12);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === 'hit') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(130, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.45);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
        osc.start(now);
        osc.stop(now + 0.48);
      }
    } catch {
      /* ignore audio block */
    }
  }

  let running = false;
  let rafId: number | null = null;
  let lastTs = 0;

  let score = 0;
  let lives = 3;
  let depthMeters = 10;
  let combo = 0;
  let comboTimer = 0;
  let invulnTimer = 0;
  let shakeTimer = 0;

  const shark = {
    x: W * 0.35,
    y: H * 0.5,
    vx: 0,
    vy: 0,
    angle: 0,
    swimPhase: 0,
    dashTimer: 0,
    dashCooldown: 0,
    chompTimer: 0,
  };

  const keys = new Set<string>();
  let pointerActive = false;
  let pointerX = shark.x;
  let pointerY = shark.y;

  const preys: PreyEntity[] = [];
  const mines: MineEntity[] = [];
  const particles: BloodParticle[] = [];
  const clouds: BloodCloud[] = [];
  const pops: PopText[] = [];
  const bubbles = Array.from({ length: 24 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 0.8 + Math.random() * 1.5,
    spd: 8 + Math.random() * 16,
  }));

  function getZonePreyKind(): { kind: PreyKind; points: number; radius: number } {
    const r = Math.random();
    if (depthMeters >= 800) {
      if (r < 0.48) return { kind: 'angler', points: 50, radius: 13 };
      return { kind: 'squid', points: 35, radius: 12 };
    }
    if (depthMeters >= 350) {
      if (r < 0.5) return { kind: 'squid', points: 35, radius: 12 };
      if (r < 0.85) return { kind: 'ray', points: 20, radius: 13 };
      return { kind: 'angler', points: 50, radius: 13 };
    }
    if (depthMeters >= 100) {
      if (r < 0.55) return { kind: 'ray', points: 20, radius: 13 };
      return { kind: 'fish', points: 10, radius: 10 };
    }
    return { kind: 'fish', points: 10, radius: 10 };
  }

  function spawnPrey(): void {
    const spec = getZonePreyKind();
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? -18 : W + 18;
    const y = 32 + Math.random() * (H - 64);
    const spd = 46 + Math.random() * 44;
    preys.push({
      x,
      y,
      vx: fromLeft ? spd : -spd,
      vy: (Math.random() - 0.5) * 24,
      kind: spec.kind,
      radius: spec.radius,
      points: spec.points,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function spawnMine(): void {
    const side = Math.floor(Math.random() * 4);
    let x = W + 24;
    let y = 36 + Math.random() * (H - 72);
    let vx = -(38 + Math.random() * 34);
    let vy = (Math.random() - 0.5) * 24;
    if (side === 1) {
      x = -24;
      vx = 38 + Math.random() * 34;
    } else if (side === 2) {
      x = 40 + Math.random() * (W - 80);
      y = -24;
      vx = (Math.random() - 0.5) * 24;
      vy = 34 + Math.random() * 28;
    }
    mines.push({ x, y, vx, vy, radius: 12, rot: Math.random() * Math.PI * 2 });
  }

  function spawnBlood(x: number, y: number): void {
    clouds.push({ x, y, r: 6, maxR: 34, life: 1 });
    const palette = ['#ef4444', '#dc2626', '#b91c1c', '#991b1b', '#f87171'];
    for (let i = 0; i < 16; i++) {
      const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.4;
      const spd = 40 + Math.random() * 95;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2 + Math.random() * 2.8,
        life: 1,
        maxLife: 0.45 + Math.random() * 0.35,
        color: palette[i % palette.length]!,
      });
    }
  }

  function triggerDash(): void {
    if (!running || shark.dashCooldown > 0) return;
    shark.dashTimer = 0.2;
    shark.dashCooldown = 0.72;
    shark.vx += Math.cos(shark.angle) * 220;
    shark.vy += Math.sin(shark.angle) * 220;
    playSfx('dash');
  }

  function updateHud(): void {
    if (scoreEl) scoreEl.textContent = String(score);
    if (depthEl) depthEl.textContent = `${Math.round(depthMeters)}m`;
    if (livesEl) livesEl.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
    if (score > bestScore) {
      bestScore = score;
      if (bestEl) bestEl.textContent = String(bestScore);
      try {
        localStorage.setItem(BEST_KEY, String(bestScore));
      } catch {
        /* ignore */
      }
    }
  }

  function resetGame(): void {
    score = 0;
    lives = 3;
    depthMeters = 10;
    combo = 0;
    comboTimer = 0;
    invulnTimer = 0;
    shakeTimer = 0;
    shark.x = W * 0.32;
    shark.y = H * 0.5;
    shark.vx = 0;
    shark.vy = 0;
    shark.angle = 0;
    shark.dashTimer = 0;
    shark.dashCooldown = 0;
    shark.chompTimer = 0;
    preys.length = 0;
    mines.length = 0;
    particles.length = 0;
    clouds.length = 0;
    pops.length = 0;
    for (let i = 0; i < 4; i++) {
      spawnPrey();
      preys[i]!.x = 180 + Math.random() * (W - 220);
    }
    updateHud();
  }

  function startGame(): void {
    resetGame();
    running = true;
    if (overlay) overlay.hidden = true;
    lastTs = performance.now();
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function endGame(): void {
    running = false;
    playSfx('over');
    if (overlay) {
      overlay.hidden = false;
      if (eyebrowEl) eyebrowEl.textContent = `MAX DEPTH ${Math.round(depthMeters)}m · BEST ${bestScore}`;
      if (titleEl) titleEl.textContent = `HUNT ENDED · ${score} PTS`;
      if (descEl) descEl.textContent = 'Dodge drifting sea mines and chain quick bites for combo multipliers.';
      if (startBtn) startBtn.textContent = 'Hunt Again';
    }
  }

  function drawHammerhead(c: CanvasRenderingContext2D): void {
    c.save();
    c.translate(shark.x, shark.y);
    c.rotate(shark.angle);

    if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0) {
      c.globalAlpha = 0.45;
    }

    const tailSwing = Math.sin(shark.swimPhase) * 0.28;
    const isDashing = shark.dashTimer > 0;
    c.strokeStyle = isDashing ? '#ffffff' : '#f4f4f5';
    c.fillStyle = '#09090b';
    c.lineWidth = 1.65;
    c.lineJoin = 'round';
    c.lineCap = 'round';

    // Articulated tail (facing +X, so tail is at -X)
    c.save();
    c.translate(-12, 0);
    c.rotate(tailSwing);
    c.beginPath();
    c.moveTo(0, -2.5);
    c.lineTo(-10, -1.2);
    c.lineTo(-18, -10);
    c.lineTo(-13, 0);
    c.lineTo(-18, 10);
    c.lineTo(-10, 1.2);
    c.lineTo(0, 2.5);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();

    // Swept pectoral fins
    c.beginPath();
    c.moveTo(4, -5);
    c.quadraticCurveTo(-2, -14, -9, -18);
    c.quadraticCurveTo(-3, -10, -2, -4.5);
    c.fill();
    c.stroke();

    c.beginPath();
    c.moveTo(4, 5);
    c.quadraticCurveTo(-2, 14, -9, 18);
    c.quadraticCurveTo(-3, 10, -2, 4.5);
    c.fill();
    c.stroke();

    // Seamless torso + wide Hammerhead cephalofoil (facing +X)
    c.beginPath();
    c.moveTo(-12, -2.5);
    c.quadraticCurveTo(-2, -6, 12, -4.5);
    c.lineTo(13, -14.5);
    c.quadraticCurveTo(18, -15, 19.5, -10.5);
    c.quadraticCurveTo(18.5, -4, 20.5, 0);
    c.quadraticCurveTo(18.5, 4, 19.5, 10.5);
    c.quadraticCurveTo(18, 15, 13, 14.5);
    c.lineTo(12, 4.5);
    c.quadraticCurveTo(-2, 6, -12, 2.5);
    c.closePath();
    c.fill();
    c.stroke();

    // Dorsal ridge
    c.beginPath();
    c.moveTo(-4, 0);
    c.lineTo(5, 0);
    c.globalAlpha *= 0.6;
    c.stroke();
    c.globalAlpha = invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0 ? 0.45 : 1;

    // Hammer tip eyes
    c.fillStyle = '#f4f4f5';
    c.beginPath();
    c.arc(16.8, -11.6, 1.2, 0, Math.PI * 2);
    c.arc(16.8, 11.6, 1.2, 0, Math.PI * 2);
    c.fill();

    // Brief bite snap arc on chomp
    if (shark.chompTimer > 0) {
      c.strokeStyle = '#ef4444';
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(21, 0, 7, -0.85, 0.85);
      c.stroke();
    }

    c.restore();
  }

  function drawPrey(c: CanvasRenderingContext2D, p: PreyEntity, near: boolean): void {
    c.save();
    const jitterX = near ? (Math.random() - 0.5) * 3 : 0;
    const jitterY = near ? (Math.random() - 0.5) * 3 : 0;
    c.translate(p.x + jitterX, p.y + jitterY);
    const dir = Math.atan2(p.vy, p.vx);
    c.rotate(dir);

    c.strokeStyle = near ? '#f87171' : '#d4d4d8';
    c.fillStyle = '#09090b';
    c.lineWidth = 1.35;
    c.lineJoin = 'round';
    c.lineCap = 'round';

    if (p.kind === 'fish') {
      c.beginPath();
      c.moveTo(-9, 0);
      c.lineTo(-13, -4);
      c.lineTo(-13, 4);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else if (p.kind === 'ray') {
      c.beginPath();
      c.moveTo(10, 0);
      c.quadraticCurveTo(2, -11, -5, -11);
      c.lineTo(-9, 0);
      c.lineTo(-5, 11);
      c.quadraticCurveTo(2, 11, 10, 0);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-9, 0);
      c.lineTo(-18, Math.sin(p.phase) * 2.5);
      c.stroke();
    } else if (p.kind === 'squid') {
      c.beginPath();
      c.moveTo(11, 0);
      c.lineTo(3, -6);
      c.lineTo(-5, -4);
      c.lineTo(-5, 4);
      c.lineTo(3, 6);
      c.closePath();
      c.fill();
      c.stroke();
      for (let t = -3; t <= 3; t += 2) {
        c.beginPath();
        c.moveTo(-5, t);
        c.quadraticCurveTo(-11, t + Math.sin(p.phase + t) * 2.2, -16, t * 1.15);
        c.stroke();
      }
    } else {
      // Abyssal Anglerfish with glowing bioluminescent lure
      c.beginPath();
      c.arc(0, 1, 9, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(2, -7);
      c.quadraticCurveTo(9, -13, 14, -7);
      c.stroke();
      c.fillStyle = near ? '#f87171' : '#e4e4e7';
      c.beginPath();
      c.arc(14.5, -6.5, 2.1, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
  }

  function drawMine(c: CanvasRenderingContext2D, m: MineEntity): void {
    c.save();
    c.translate(m.x, m.y);
    c.rotate(m.rot);
    c.strokeStyle = '#71717a';
    c.fillStyle = '#18181b';
    c.lineWidth = 1.4;

    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      c.beginPath();
      c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      c.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      c.stroke();
    }
    c.beginPath();
    c.arc(0, 0, 8.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#dc2626';
    c.beginPath();
    c.arc(0, 0, 2.6, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function loop(ts: number): void {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (running) {
      depthMeters = Math.min(1400, 10 + score * 2.2);
      if (comboTimer > 0) {
        comboTimer -= dt;
        if (comboTimer <= 0) combo = 0;
      }
      if (invulnTimer > 0) invulnTimer -= dt;
      if (shakeTimer > 0) shakeTimer -= dt;
      if (shark.dashTimer > 0) shark.dashTimer -= dt;
      if (shark.dashCooldown > 0) shark.dashCooldown -= dt;
      if (shark.chompTimer > 0) shark.chompTimer -= dt;

      // Keyboard steering
      let ax = 0;
      let ay = 0;
      if (keys.has('w') || keys.has('arrowup')) ay -= 1;
      if (keys.has('s') || keys.has('arrowdown')) ay += 1;
      if (keys.has('a') || keys.has('arrowleft')) ax -= 1;
      if (keys.has('d') || keys.has('arrowright')) ax += 1;

      if (ax !== 0 || ay !== 0) {
        pointerActive = false;
        const len = Math.hypot(ax, ay);
        shark.vx += (ax / len) * 680 * dt;
        shark.vy += (ay / len) * 680 * dt;
      } else if (pointerActive) {
        const dx = pointerX - shark.x;
        const dy = pointerY - shark.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) {
          const pull = Math.min(240, dist * 4.2);
          shark.vx += ((dx / dist) * pull - shark.vx) * Math.min(1, dt * 8);
          shark.vy += ((dy / dist) * pull - shark.vy) * Math.min(1, dt * 8);
        }
      }

      const damping = shark.dashTimer > 0 ? 0.96 : 0.9;
      shark.vx *= Math.pow(damping, dt * 60);
      shark.vy *= Math.pow(damping, dt * 60);

      shark.x = Math.max(22, Math.min(W - 22, shark.x + shark.vx * dt));
      shark.y = Math.max(22, Math.min(H - 22, shark.y + shark.vy * dt));

      const spd = Math.hypot(shark.vx, shark.vy);
      if (spd > 6) {
        const targetAngle = Math.atan2(shark.vy, shark.vx);
        let diff = targetAngle - shark.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        shark.angle += diff * Math.min(1, dt * 11);
      }
      shark.swimPhase += dt * (5.5 + Math.min(14, spd * 0.055));

      // Maintain prey & mine counts based on depth
      const targetPrey = 5;
      if (preys.length < targetPrey && Math.random() < dt * 2.4) spawnPrey();
      const maxMines = Math.min(6, 2 + Math.floor(depthMeters / 260));
      if (mines.length < maxMines && Math.random() < dt * 0.9) spawnMine();

      // Update prey (flee when shark gets close!)
      for (let i = preys.length - 1; i >= 0; i--) {
        const p = preys[i]!;
        p.phase += dt * 7;
        const dx = p.x - shark.x;
        const dy = p.y - shark.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 105 && dist > 1) {
          p.vx += (dx / dist) * 195 * dt;
          p.vy += (dy / dist) * 195 * dt;
        }
        const pSpd = Math.hypot(p.vx, p.vy);
        if (pSpd > 135) {
          p.vx = (p.vx / pSpd) * 135;
          p.vy = (p.vy / pSpd) * 135;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Wrap softly vertically
        if (p.y < 16 || p.y > H - 16) p.vy *= -1;
        if (p.x < -36 || p.x > W + 36) {
          preys.splice(i, 1);
          continue;
        }

        // Bite collision!
        const mouthX = shark.x + Math.cos(shark.angle) * 16;
        const mouthY = shark.y + Math.sin(shark.angle) * 16;
        if (Math.hypot(p.x - mouthX, p.y - mouthY) < p.radius + 13) {
          combo++;
          comboTimer = 2.6;
          const mult = Math.min(4, 1 + Math.floor((combo - 1) / 2));
          const gained = p.points * mult;
          score += gained;
          shark.chompTimer = 0.22;
          spawnBlood(p.x, p.y);
          pops.push({
            x: p.x,
            y: p.y - 8,
            text: mult > 1 ? `+${gained} x${mult}` : `+${gained}`,
            life: 1,
            color: '#f87171',
          });
          playSfx('bite');
          preys.splice(i, 1);
          updateHud();
        }
      }

      // Update sea mines
      for (let i = mines.length - 1; i >= 0; i--) {
        const m = mines[i]!;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.rot += dt * 0.9;
        if (m.x < -40 || m.x > W + 40 || m.y < -40 || m.y > H + 40) {
          mines.splice(i, 1);
          continue;
        }

        if (invulnTimer <= 0 && Math.hypot(m.x - shark.x, m.y - shark.y) < m.radius + 13) {
          lives--;
          invulnTimer = 1.4;
          shakeTimer = 0.28;
          combo = 0;
          spawnBlood(m.x, m.y);
          pops.push({ x: shark.x, y: shark.y - 14, text: 'MINE!', life: 1, color: '#ef4444' });
          mines.splice(i, 1);
          playSfx('hit');
          updateHud();
          if (lives <= 0) {
            endGame();
          }
        }
      }
    }

    // Update ambient bubbles, blood clouds, droplets, score pops
    bubbles.forEach((b) => {
      b.y -= b.spd * dt;
      if (b.y < -4) {
        b.y = H + 4;
        b.x = Math.random() * W;
      }
    });

    for (let i = clouds.length - 1; i >= 0; i--) {
      const cl = clouds[i]!;
      cl.life -= dt * 1.15;
      cl.r += (cl.maxR - cl.r) * Math.min(1, dt * 6);
      if (cl.life <= 0) clouds.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i]!;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.92;
      pt.vy *= 0.92;
      pt.life -= dt / pt.maxLife;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = pops.length - 1; i >= 0; i--) {
      const pp = pops[i]!;
      pp.y -= 28 * dt;
      pp.life -= dt * 1.3;
      if (pp.life <= 0) pops.splice(i, 1);
    }

    // Render frame
    ctx!.save();
    if (shakeTimer > 0) {
      ctx!.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    }

    // Deep carbon ocean canvas
    ctx!.fillStyle = '#09090b';
    ctx!.fillRect(0, 0, W, H);

    // Subtle sonar dot grid
    ctx!.fillStyle = 'rgba(244,244,245,0.045)';
    for (let gx = 16; gx < W; gx += 28) {
      for (let gy = 16; gy < H; gy += 28) {
        ctx!.fillRect(gx, gy, 1.5, 1.5);
      }
    }

    // Rising bubbles
    ctx!.strokeStyle = 'rgba(244,244,245,0.12)';
    ctx!.lineWidth = 1;
    bubbles.forEach((b) => {
      ctx!.beginPath();
      ctx!.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx!.stroke();
    });

    // Blood clouds
    clouds.forEach((cl) => {
      const grad = ctx!.createRadialGradient(cl.x, cl.y, 1, cl.x, cl.y, cl.r);
      grad.addColorStop(0, `rgba(185, 28, 28, ${(cl.life * 0.65).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(127, 29, 29, 0)');
      ctx!.fillStyle = grad;
      ctx!.beginPath();
      ctx!.arc(cl.x, cl.y, cl.r, 0, Math.PI * 2);
      ctx!.fill();
    });

    // Blood droplets
    particles.forEach((pt) => {
      ctx!.globalAlpha = Math.max(0, pt.life);
      ctx!.fillStyle = pt.color;
      ctx!.beginPath();
      ctx!.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx!.fill();
    });
    ctx!.globalAlpha = 1;

    // Entities
    mines.forEach((m) => drawMine(ctx!, m));
    preys.forEach((p) => {
      const near = Math.hypot(p.x - shark.x, p.y - shark.y) < 105;
      drawPrey(ctx!, p, near);
    });
    drawHammerhead(ctx!);

    // Floating score pops
    ctx!.font = '600 11px "JetBrains Mono", monospace';
    ctx!.textAlign = 'center';
    pops.forEach((pp) => {
      ctx!.globalAlpha = Math.max(0, pp.life);
      ctx!.fillStyle = pp.color;
      ctx!.fillText(pp.text, pp.x, pp.y);
    });
    ctx!.globalAlpha = 1;
    ctx!.restore();

    if (running || particles.length > 0 || clouds.length > 0) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  }

  // Paint a clean static idle preview frame right on load
  resetGame();
  lastTs = performance.now();
  loop(lastTs);

  startBtn?.addEventListener('click', startGame);
  restartBtn?.addEventListener('click', startGame);

  muteBtn?.addEventListener('click', () => {
    muted = !muted;
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.textContent = muted ? 'SFX: Off' : 'SFX: On';
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!running) return;
    const rect = canvas.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / rect.width) * W;
    pointerY = ((e.clientY - rect.top) / rect.height) * H;
    pointerActive = true;
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (!running) return;
    const rect = canvas.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / rect.width) * W;
    pointerY = ((e.clientY - rect.top) / rect.height) * H;
    pointerActive = true;
    triggerDash();
  });

  window.addEventListener('keydown', (e) => {
    if (!running) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    if (k === ' ') {
      triggerDash();
      return;
    }
    keys.add(k);
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
  });
}

initHammerheadGame();
