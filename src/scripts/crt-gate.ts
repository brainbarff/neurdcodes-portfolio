const SESSION_KEY = 'neurdcodes-gate-v3';

interface CrawlingBug {
  u: number;
  v: number;
  angle: number;
  legPhase: number;
  sx: number;
  sy: number;
}

interface SquashSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  char: string;
}

interface CrumbleGlyph {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  char: string;
  size: number;
  alpha: number;
  isEye: boolean;
  delay: number;
}

interface TrailNode {
  x: number;
  y: number;
  born: number;
}

interface VoidRift {
  x: number;
  y: number;
  born: number;
  maxR: number;
  seed: number;
}

interface GlassShard {
  pts: Array<[number, number]>;
  cx: number;
  cy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  delay: number;
  hasPrism: boolean;
}

interface ShatterDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  isWhite: boolean;
}

// Pure Web Audio API + Web Speech API: Scary deep-ocean horror ambience, Jaws lunge/bite crunch, glass shatter & CRT SFX
class GatekeeperAudio {
  private ctx: AudioContext | null = null;
  private humGain: GainNode | null = null;
  private humOscs: OscillatorNode[] = [];
  private pulseTimer: number | null = null;
  private pulseStep = 0;
  muted = false;
  speaking = false;
  speakIntensity = 0;
  private speakTimer: number | null = null;
  private lastSpokeAt = 0;
  private onSpeechDoneCb: (() => void) | null = null;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  // Scary abyssal sub-drone + detuned horror beat + slow menacing Jaws-inspired two-note low pulse
  startAmbientHum(): void {
    const ctx = this.ensureCtx();
    if (!ctx || this.humGain) return;
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 1.1);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 145;
    lp.Q.value = 2.4;

    // Detuned abyssal minor-second dread oscillators (38Hz & 40.3Hz beating rumble + eerie 76Hz overtone)
    const o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = 38;
    const o2 = ctx.createOscillator();
    o2.type = 'sawtooth';
    o2.frequency.value = 40.3;
    const o3 = ctx.createOscillator();
    o3.type = 'triangle';
    o3.frequency.value = 76.5;

    o1.connect(lp);
    o2.connect(lp);
    o3.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    o1.start(now);
    o2.start(now);
    o3.start(now);

    this.humGain = gain;
    this.humOscs = [o1, o2, o3];

    // Slow ominous Jaws-inspired minor-second sub-bass pulse (E1 41.2Hz -> F1 43.65Hz)
    if (this.pulseTimer !== null) window.clearInterval(this.pulseTimer);
    this.pulseStep = 0;
    this.pulseTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || !this.humGain) return;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = this.pulseStep % 2 === 0 ? 41.2 : 43.65;
      this.pulseStep++;
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(160, t0);
      flt.frequency.exponentialRampToValueAtTime(68, t0 + 0.65);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.068, t0 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.72);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.75);
    }, 1180);
  }

  stopAmbientHum(): void {
    if (this.pulseTimer !== null) {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
    if (!this.ctx || !this.humGain) return;
    const now = this.ctx.currentTime;
    try {
      this.humGain.gain.cancelScheduledValues(now);
      this.humGain.gain.setValueAtTime(Math.max(0.0001, this.humGain.gain.value), now);
      this.humGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      const oscs = this.humOscs;
      window.setTimeout(() => {
        oscs.forEach((o) => {
          try { o.stop(); } catch { /* ignore */ }
        });
      }, 280);
    } catch { /* ignore */ }
    this.humGain = null;
    this.humOscs = [];
  }

  // Terrifying Jaws lunge scream -> violent jaw-snap bite crunch!
  biteLunge(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Dissonant horror string/brass swell as jaws open wide
    [138, 146.8].forEach((freq) => {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 2.1, now + 0.34);
      flt.type = 'bandpass';
      flt.frequency.value = 640;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.085, now + 0.3);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);
    });
  }

  biteChomp(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Massive chest-thump jaw impact boom
    const boom = ctx.createOscillator();
    const bg = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(140, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + 0.32);
    bg.gain.setValueAtTime(0.32, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    boom.connect(bg);
    bg.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.36);

    // 2. Sharp bone/teeth snap crack + tearing crunch
    const len = Math.floor(ctx.sampleRate * 0.34);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.28);
    bp.Q.value = 1.2;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);
  }

  // Crisp CRT mechanical relay tick on button hover / raster scan
  hoverTick(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.028);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  // Soft digital raster chatter pulse during 4.0s line-by-line ASCII text stream
  streamTick(rowIndex: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'square';
    const base = 190 + (rowIndex % 9) * 28 + Math.random() * 24;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.022);
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    gain.gain.setValueAtTime(0.022, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.024);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.026);
  }

  // Deep cinematic sub-bass rise swell during the 1.0s Hammerhead emergence
  riseSwell(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(52, now);
    osc.frequency.exponentialRampToValueAtTime(118, now + 0.85);
    osc.frequency.exponentialRampToValueAtTime(64, now + 1.05);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(140, now);
    lp.frequency.exponentialRampToValueAtTime(620, now + 0.8);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.75);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.12);
  }

  // ENTER breach tension riser while zooming into the talking Hammerhead
  enterZoomDrone(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 1.8);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(200, now);
    lp.frequency.exponentialRampToValueAtTime(1100, now + 1.8);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 1.4);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 2.15);
  }

  blip(freq = 520, duration = 0.045, type: OscillatorType = 'square', gainVal = 0.04): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(55, freq * 0.55), ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  staticBurst(duration = 0.25, gainVal = 0.07): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - (i / len) * 0.5);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  // Multi-layered realistic glass crack + cascading crystalline shard tinkle SFX!
  glassBreak(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const crackLen = Math.floor(ctx.sampleRate * 0.22);
    const crackBuf = ctx.createBuffer(1, crackLen, ctx.sampleRate);
    const crackData = crackBuf.getChannelData(0);
    for (let i = 0; i < crackLen; i++) {
      crackData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (crackLen * 0.14));
    }
    const crackSrc = ctx.createBufferSource();
    crackSrc.buffer = crackBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.28, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    crackSrc.connect(hp);
    hp.connect(crackGain);
    crackGain.connect(ctx.destination);
    crackSrc.start(now);

    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(135, now);
    thud.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    thudGain.gain.setValueAtTime(0.24, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.24);

    const shardTimings = [
      0.01, 0.04, 0.09, 0.16, 0.24,
      0.66, 0.72, 0.79, 0.85, 0.94, 1.02, 1.12, 1.24, 1.36, 1.48
    ];
    shardTimings.forEach((delay, idx) => {
      const t0 = now + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      const baseFreq = 2600 + Math.random() * 4800;
      osc.frequency.setValueAtTime(baseFreq, t0);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (0.85 + Math.random() * 0.12), t0 + 0.14);
      const amp = idx < 5 ? 0.075 : 0.045 + Math.random() * 0.035;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.12 + Math.random() * 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.28);
    });

    const avalStart = now + 0.68;
    const avalLen = Math.floor(ctx.sampleRate * 0.55);
    const avalBuf = ctx.createBuffer(1, avalLen, ctx.sampleRate);
    const avalData = avalBuf.getChannelData(0);
    for (let i = 0; i < avalLen; i++) {
      avalData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (avalLen * 0.36));
    }
    const avalSrc = ctx.createBufferSource();
    avalSrc.buffer = avalBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 4200;
    bp.Q.value = 0.9;
    const avalGain = ctx.createGain();
    avalGain.gain.setValueAtTime(0.16, avalStart);
    avalGain.gain.exponentialRampToValueAtTime(0.001, avalStart + 0.55);
    avalSrc.connect(bp);
    bp.connect(avalGain);
    avalGain.connect(ctx.destination);
    avalSrc.start(avalStart);
  }

  crumbleSound(): void {
    this.staticBurst(0.75, 0.15);
    this.blip(92, 0.45, 'sawtooth', 0.11);
  }

  // Visceral tactile bug-squash crunch + pop
  squash(): void {
    this.staticBurst(0.065, 0.1);
    this.blip(780, 0.045, 'sawtooth', 0.065);
    window.setTimeout(() => this.blip(145, 0.085, 'triangle', 0.06), 28);
  }

  // Authentic CRT TV switch relay click + falling high-voltage flyback capacitor whine
  powerDown(): void {
    this.stopAmbientHum();
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Mechanical relay snap
    this.staticBurst(0.03, 0.12);
    // Falling CRT flyback discharge whistle
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3400, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.68);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.68);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  speak(
    text: string,
    aggressive = false,
    forcePlay = false,
    cooldownMs = 1800,
    onDone?: () => void
  ): void {
    const now = performance.now();
    if (!forcePlay && now - this.lastSpokeAt < cooldownMs) {
      onDone?.();
      return;
    }
    this.lastSpokeAt = now;

    if (this.speakTimer !== null) window.clearTimeout(this.speakTimer);
    this.speaking = true;
    this.speakIntensity = aggressive ? 1 : 0.78;
    this.onSpeechDoneCb = onDone ?? null;

    const finish = () => {
      if (this.speakTimer !== null) {
        window.clearTimeout(this.speakTimer);
        this.speakTimer = null;
      }
      this.speaking = false;
      this.speakIntensity = 0;
      const cb = this.onSpeechDoneCb;
      this.onSpeechDoneCb = null;
      cb?.();
    };

    const fallbackDuration = Math.max(1700, Math.min(4000, text.length * 68));

    if ((!this.muted || forcePlay) && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.pitch = aggressive ? 0.3 : 0.44;
        utt.rate = aggressive ? 0.92 : 0.86;
        utt.volume = 0.94;

        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => /en/i.test(v.lang) && /(david|mark|george|male|google us)/i.test(v.name)) ||
          voices.find((v) => /en/i.test(v.lang));
        if (preferred) utt.voice = preferred;

        utt.onend = finish;
        utt.onerror = finish;
        window.speechSynthesis.speak(utt);
      } catch {
        /* fallback timer below handles completion */
      }
    }

    if (!this.muted || forcePlay) {
      this.blip(aggressive ? 110 : 140, 0.18, 'sawtooth', 0.045);
    }

    this.speakTimer = window.setTimeout(finish, fallbackDuration);
  }

  stopSpeech(): void {
    if (this.speakTimer !== null) window.clearTimeout(this.speakTimer);
    this.speakTimer = null;
    this.speaking = false;
    this.speakIntensity = 0;
    this.onSpeechDoneCb = null;
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
    }
  }
}

/**
 * Full-bleed edge-to-edge convex CRT glass projection with wide overscan
 * so curved ASCII rows pack densely into all 4 corners with ZERO black oval cutouts.
 */
function projectOnCurvedCrt(
  un: number,
  vn: number,
  relief: number,
  camX: number,
  camY: number,
  zoom: number,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number
): { sx: number; sy: number; persp: number; angle: number } {
  const u = un - camX * 0.065;
  const v = vn - camY * 0.05;
  const r2 = u * u + v * v;

  // Authentic close-up CRT barrel bowing without collapsing the 4 screen corners
  const bowedX = u * (1 - 0.042 * v * v);
  const bowedY = v * (1 - 0.115 * u * u);

  const depthScale = (1.12 - 0.055 * Math.min(2.4, r2)) * zoom;
  const reliefLift = relief * 0.24 * zoom;
  const persp = Math.max(0.76, depthScale + reliefLift);

  const sx = cx + bowedX * halfW * persp + camX * relief * 32 * zoom;
  const sy = cy + bowedY * halfH * persp + camY * relief * 20 * zoom;
  const angle = -u * v * 0.19;

  return { sx, sy, persp, angle };
}

/**
 * Evaluates a genuinely terrifying, horror-grade JAWS Great White Shark 3D relief:
 * - Sharp conical battle-scarred snout + towering dorsal fin + deep nostril pits + 5 diagonal gill slashes
 * - Deeply shadowed angry slanted orbital sockets (\ /) with piercing blood-red predator eyes
 * - Sinister angular snarling maw (sharp inverted-V upper arch, downward-slashed corners, NOT a round O!)
 *   with long uneven jagged razor fangs + ominous deep-crimson throat abyss!
 */
function evalCrtRelief(
  u: number,
  v: number,
  t: number,
  jawOpen: number,
  riseScale: number
): {
  height: number;
  isEye: boolean;
  isDarkDetail: boolean;
  isMouthHole: boolean;
  isTooth: boolean;
  isGum: boolean;
  isCheekGlow: boolean;
} {
  if (riseScale <= 0.005) {
    return {
      height: 0,
      isEye: false,
      isDarkDetail: false,
      isMouthHole: false,
      isTooth: false,
      isGum: false,
      isCheekGlow: false
    };
  }

  const breathe = Math.sin(t * 1.7) * 0.01;
  const ax = Math.abs(u);
  const effectiveJaw = 0.24 + jawOpen * 0.96;
  let h = 0;

  // 1. Towering Razor Dorsal Fin rising behind the snout apex
  if (v < -0.52 && v > -0.88) {
    const finT = (-0.52 - v) / 0.36;
    const finHalfW = (1 - Math.pow(finT, 0.8)) * 0.115 + 0.008;
    const dx = u / finHalfW;
    if (Math.abs(dx) < 1) {
      h = Math.max(h, Math.sqrt(1 - dx * dx) * (0.72 - finT * 0.22));
    }
  }

  // 2. Sharp Angular Bullet Snout & Heavy Predatory Great White Head
  const headTop = -0.64 + breathe;
  const headBot = 0.56 + jawOpen * 0.16;
  if (v >= headTop && v <= headBot) {
    const vt = (v - headTop) / (headBot - headTop);
    let halfW: number;
    if (vt < 0.34) {
      // Narrow, razor-pointed conical snout
      halfW = 0.016 + Math.pow(vt / 0.34, 0.82) * 0.27;
    } else if (vt < 0.72) {
      // Broad muscular cheek/jaw flare
      halfW = 0.286 + Math.sin(((vt - 0.34) / 0.38) * Math.PI) * 0.075;
    } else {
      // Tapered muscular throat
      halfW = 0.286 * (1 - Math.pow((vt - 0.72) / 0.28, 1.3)) + 0.045;
    }
    const dx = u / halfW;
    if (Math.abs(dx) < 1) {
      const cylinder = Math.pow(Math.max(0, 1 - dx * dx), 0.62) * 0.88;
      // High-contrast top-lit snout ridge + heavy furrowed brow ridges
      const noseRidge = vt < 0.42 ? Math.exp(-Math.pow(u / 0.062, 2)) * 0.24 : 0;
      const browBone = vt > 0.24 && vt < 0.38 ? Math.exp(-Math.pow((ax - 0.17) / 0.065, 2)) * 0.18 : 0;
      h = Math.max(h, cylinder + noseRidge + browBone);
    }
  }

  // 3. Swept Predatory Pectoral Fins
  if (v > 0.18 && v < 0.62 && ax > 0.24 && ax < 0.64) {
    const pt = (ax - 0.24) / 0.4;
    const pecY = 0.27 + pt * 0.23;
    const pecH = (1 - pt * 0.8) * 0.1;
    const pdy = (v - pecY) / pecH;
    if (Math.abs(pdy) < 1) {
      h = Math.max(h, Math.sqrt(1 - pdy * pdy) * 0.56 * (1 - pt * 0.35));
    }
  }

  // 4. Deep Shadowed Horror Details: Nostril Pits, Slanted Angry Eye Sockets (\ /), Battle Scar & 5 Gill Slashes
  const nostrilL = Math.hypot((u + 0.068) / 0.02, (v + 0.38) / 0.015) < 1;
  const nostrilR = Math.hypot((u - 0.068) / 0.02, (v + 0.38) / 0.015) < 1;

  // Deep slanted hollow eye socket angling aggressively DOWN toward the snout bridge (\ on left, / on right!)
  const socketCenterY = -0.225 + (0.21 - ax) * 0.36;
  const isEyeSocket = ax > 0.125 && ax < 0.245 && Math.abs(v - socketCenterY) < 0.032;

  // Diagonal battle-scar slash across left cheek/snout
  const isScar = u > -0.14 && u < -0.02 && Math.abs(v - (-0.42 + (u + 0.14) * 1.15)) < 0.012;

  // 5 dark diagonal gill slashes per flank
  let isGillSlit = false;
  if (ax > 0.255 && ax < 0.355 && v > -0.06 && v < 0.26) {
    const gillPhase = ((v + 0.06 - (ax - 0.255) * 0.38) / 0.062) % 1;
    if (gillPhase > 0.7 && gillPhase < 0.96) {
      isGillSlit = true;
    }
  }

  // Piercing razor-thin slanted blood-red predator eyes glaring inside the deep black sockets!
  const eyeLineY = -0.22 + (0.21 - ax) * 0.36;
  const isEye = riseScale > 0.55 && ax > 0.15 && ax < 0.222 && Math.abs(v - eyeLineY) < 0.014;

  const isDarkDetail = riseScale > 0.58 && !isEye && (nostrilL || nostrilR || isEyeSocket || isScar || isGillSlit);

  // 5. Sinister Angular Snarling JAWS Maw (sharp pointed inverted-V upper arch, slashing down at corners — NOT a round O!)
  const mouthRx = 0.245 + Math.min(0.08, jawOpen * 0.055);
  const uNorm = Math.min(1, ax / mouthRx);

  // Sharp triangular/parabolic snarl peak under the nose, slashing hard downward at jaw corners
  const upperArchY = -0.15 - jawOpen * 0.055 + Math.pow(uNorm, 1.45) * 0.31 + breathe;
  // Angular jagged lower jaw: narrow V-chin dropping menacingly during talk/bite
  const lowerArchY = 0.03 + effectiveJaw * 0.24 - Math.pow(uNorm, 1.35) * 0.05 + breathe;

  let isMouthHole = false;
  let isTooth = false;
  let isGum = false;

  if (riseScale > 0.6 && ax < mouthRx * 1.05 && v >= upperArchY - 0.042 && v <= lowerArchY + 0.04) {
    // 11 jagged uneven triangular razor fangs (longer central fangs, tapering toward corners!)
    const toothPhase = Math.abs((u / mouthRx) * 11) % 2;
    const toothPeak = 1 - Math.abs(toothPhase - 1); // 0..1 razor-sharp triangle tip
    const fangScale = 1 - uNorm * 0.42;
    const upperToothLen = (0.068 + Math.min(0.045, jawOpen * 0.035)) * fangScale;
    const lowerToothLen = (0.054 + Math.min(0.036, jawOpen * 0.028)) * fangScale;

    const upperToothTip = upperArchY + upperToothLen * toothPeak;
    const lowerToothTip = lowerArchY - lowerToothLen * (1 - toothPeak);

    if (ax < mouthRx * 0.96 && v >= upperArchY - 0.006 && v <= upperToothTip) {
      isTooth = true;
    } else if (ax < mouthRx * 0.92 && v <= lowerArchY + 0.006 && v >= lowerToothTip) {
      isTooth = true;
    } else if (ax < mouthRx * 0.98 && v > upperArchY && v < lowerArchY) {
      isMouthHole = true;
      h = 0.03;
    } else if (v >= upperArchY - 0.04 && v < upperArchY) {
      isGum = true;
    } else if (v > lowerArchY && v <= lowerArchY + 0.036) {
      isGum = true;
    }
  }

  const isCheekGlow =
    riseScale > 0.7 &&
    jawOpen > 0.35 &&
    !isMouthHole &&
    !isTooth &&
    !isGum &&
    !isDarkDetail &&
    ax < mouthRx * 1.25 &&
    v > upperArchY - 0.07 &&
    v < lowerArchY + 0.07 &&
    h > 0.3;

  return {
    height: Math.min(1, h * riseScale),
    isEye,
    isDarkDetail,
    isMouthHole,
    isTooth,
    isGum,
    isCheekGlow
  };
}

const BIOS_SCREEN_LINES = [
  'NEURDCODES BIOS v2.7',
  '(C) 2026 LUIZ BALLEZA · RODRIGUEZ, RIZAL',
  '',
  'CPU STI-BSIT-8 .................................... OK',
  'MEMORY 640K ....................................... OK',
  'VIDEO ADAPTER ..................................... OK',
  'GLYPH BUFFER ...................................... OK',
  'JAWS.SYS .......................................... OK',
  'SOUND DEVICE ...................................... OK',
  'VOICE DRIVER ...................................... OK',
  'NETWORK LINK ...................................... OK',
  '',
  'SYSTEM READY'
];

const BIOS_BOOT_LINES = [
  '> MOUNTING JAWS.SYS...',
  '> ALLOCATING ABYSSAL GLYPH BUFFER [4096B] ... OK',
  '> WAKING GREAT WHITE GATEKEEPER...'
];

const EXIT_CRASH_LINES = [
  'FATAL 0x0000DEAD: core bitten',
  'glyph buffer ruptured @7FFE12A4',
  'jaws.sys: fatal hemorrhage',
  'gatekeeper.exe: feeding complete',
  'NO SIGNAL',
  '> boot neurdcodes.dev'
];

const ASCII_POOL =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+[]{}<>/?;:|~';

const VOICE_LINES = {
  greet: [
    'Welcome to the deep end of neurdcodes. Enter if you dare.',
    'You came back into my waters. Luiz is waiting inside.'
  ],
  enter: [
    'You want inside? Let me get a closer look at you first.',
    'Opening the jaws. Step right in... if you dare.'
  ],
  provoked: [
    'Hey! Watch the teeth.',
    'Do not poke the Great White.',
    'Touch the glass again and I bite.',
    'You are going to need a bigger monitor.'
  ],
  bugMilestones: {
    3: 'Three bugs eliminated. Clean code only.',
    7: 'Seven down. You debug like a backend engineer.',
    15: 'Fifteen bugs squashed. Production is safe.'
  } as Record<number, string>,
  mute: ['Trying to silence the abyss? Fine. Have it your way.'],
  idle: [
    'Still floating there? Click enter before I get hungry.',
    'Backend systems nominal. Ready when you are.'
  ]
};

function pickLine(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)]!;
}

/**
 * Multi-phase 3D glass-shatter engine (~2.4s total)
 */
function runLivePageShatter(
  shatterEl: HTMLElement,
  canvas: HTMLCanvasElement,
  errorsEl: HTMLElement,
  accent: string,
  onComplete: () => void
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    onComplete();
    return;
  }

  shatterEl.hidden = false;
  errorsEl.innerHTML = '';

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const ox = W * 0.5;
  const oy = H * 0.48;
  const rays = 12;
  const ring1: Array<[number, number]> = [];
  const ring2: Array<[number, number]> = [];
  const ring3: Array<[number, number]> = [];

  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.24;
    const r1 = Math.min(W, H) * (0.16 + Math.random() * 0.08);
    const r2 = Math.min(W, H) * (0.39 + Math.random() * 0.14);
    const r3 = Math.max(W, H) * 0.96;
    ring1.push([ox + Math.cos(a) * r1, oy + Math.sin(a) * r1]);
    ring2.push([ox + Math.cos(a) * r2, oy + Math.sin(a) * r2]);
    ring3.push([ox + Math.cos(a) * r3, oy + Math.sin(a) * r3]);
  }

  const shards: GlassShard[] = [];
  function addShard(pts: Array<[number, number]>, delay: number): void {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const ang = Math.atan2(cy - oy, cx - ox);
    shards.push({
      pts,
      cx,
      cy,
      x: 0,
      y: 0,
      vx: Math.cos(ang) * (0.9 + Math.random() * 2.6),
      vy: Math.sin(ang) * 1.1 - 1.2 + Math.random() * 1.6,
      rot: 0,
      vrot: (Math.random() - 0.5) * 0.055,
      delay,
      hasPrism: Math.random() < 0.48
    });
  }

  for (let i = 0; i < rays; i++) {
    const n = (i + 1) % rays;
    addShard([[ox, oy], ring1[i]!, ring1[n]!], 680 + Math.random() * 180);
    addShard([ring1[i]!, ring2[i]!, ring2[n]!, ring1[n]!], 800 + Math.random() * 220);
    addShard([ring2[i]!, ring3[i]!, ring3[n]!, ring2[n]!], 920 + Math.random() * 240);
  }

  const dust: ShatterDust[] = Array.from({ length: 85 }, () => {
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.2 + Math.random() * 4.8;
    return {
      x: ox + (Math.random() - 0.5) * 140,
      y: oy + (Math.random() - 0.5) * 140,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 1.1,
      size: 1.5 + Math.random() * 2.6,
      life: 1,
      isWhite: Math.random() < 0.42
    };
  });

  const errorSpecs = [
    { t: 160, type: 'box', cls: 'amber', head: 'CRITICAL 0x66872EE2', body: 'DOM tree corrupted @7FFE12', top: '12%', left: '8%' },
    { t: 310, type: 'raw', text: '> unhandled exception in neurdcodes.ts:4321', top: '8%', left: '34%' },
    { t: 460, type: 'box', cls: 'amber', head: 'EXCEPTION 0xD4E1C276', body: 'segmentation fault (core dumped)', top: '26%', left: '24%' },
    { t: 580, type: 'raw', text: '> NO SIGNAL', top: '54%', left: '3%' },
    { t: 700, type: 'box', cls: 'red', head: 'SYSTEM ERROR 0x41D8ECD0', body: 'shark.exe has root access', top: '35%', left: '48%' },
    { t: 840, type: 'box', cls: 'amber', head: 'CRITICAL 0x741845D6', body: 'render.sys: SCREEN CRACKED', top: '24%', left: '36%' },
    { t: 970, type: 'raw', text: '> access violation at 0x0000B4FF', top: '44%', left: '56%' },
    { t: 1090, type: 'box', cls: 'red', head: 'SYSTEM ERROR 0x182A1A3F', body: 'kernel panic: glass buffer overflow', top: '22%', left: '63%' },
    { t: 1220, type: 'box', cls: 'red', head: 'SYSTEM ERROR 0x610E3C97', body: 'FATAL 0x0000DEAD: neurdcodes halted', top: '29%', left: '4%' },
    { t: 1340, type: 'raw', text: '> kernel panic: glass buffer overflow', top: '61%', left: '12%' }
  ];

  const spawnedEls: HTMLElement[] = [];
  const timers: number[] = [];

  errorSpecs.forEach((spec) => {
    const id = window.setTimeout(() => {
      const el = document.createElement('div');
      if (spec.type === 'box') {
        el.className = `crt-fatal-box crt-fatal-box--${spec.cls}`;
        el.innerHTML = `<div class="crt-fatal-box__head">${spec.head}</div><div class="crt-fatal-box__body">${spec.body}</div>`;
      } else {
        el.className = 'crt-raw-err';
        el.textContent = spec.text ?? '';
      }
      el.style.top = spec.top;
      el.style.left = spec.left;
      errorsEl.appendChild(el);
      spawnedEls.push(el);
    }, spec.t);
    timers.push(id);
  });

  timers.push(
    window.setTimeout(() => {
      spawnedEls.forEach((el, idx) => {
        window.setTimeout(() => el.remove(), idx * 35);
      });
    }, 1680)
  );

  document.body.classList.add('crt-shaking');
  timers.push(window.setTimeout(() => document.body.classList.remove('crt-shaking'), 680));

  const start = performance.now();
  const TOTAL_MS = 2380;

  function drawShatter(now: number): void {
    const elapsed = now - start;
    if (elapsed >= TOTAL_MS) {
      timers.forEach((id) => window.clearTimeout(id));
      document.body.classList.remove('crt-shaking');
      errorsEl.innerHTML = '';
      shatterEl.hidden = true;
      onComplete();
      return;
    }

    ctx!.clearRect(0, 0, W, H);

    if (elapsed >= 1940) {
      ctx!.fillStyle = '#000000';
      ctx!.fillRect(0, 0, W, H);
      requestAnimationFrame(drawShatter);
      return;
    }

    if (elapsed > 720) {
      const voidAlpha = Math.min(1, (elapsed - 720) / 680);
      ctx!.fillStyle = `rgba(2, 2, 4, ${voidAlpha.toFixed(3)})`;
      ctx!.fillRect(0, 0, W, H);
    }

    const crackProg = Math.min(1, elapsed / 620);
    if (elapsed < 860) {
      ctx!.save();
      ctx!.strokeStyle = accent;
      ctx!.shadowColor = accent;
      ctx!.shadowBlur = 11;
      ctx!.lineWidth = 2.3;
      for (let i = 0; i < rays; i++) {
        const p1 = ring1[i]!;
        const p2 = ring2[i]!;
        const p3 = ring3[i]!;
        ctx!.beginPath();
        ctx!.moveTo(ox, oy);
        ctx!.lineTo(ox + (p1[0] - ox) * crackProg, oy + (p1[1] - oy) * crackProg);
        if (crackProg > 0.32) {
          const t2 = Math.min(1, (crackProg - 0.32) / 0.36);
          ctx!.lineTo(p1[0] + (p2[0] - p1[0]) * t2, p1[1] + (p2[1] - p1[1]) * t2);
        }
        if (crackProg > 0.65) {
          const t3 = Math.min(1, (crackProg - 0.65) / 0.35);
          ctx!.lineTo(p2[0] + (p3[0] - p2[0]) * t3, p2[1] + (p3[1] - p2[1]) * t3);
        }
        ctx!.stroke();
      }
      if (crackProg > 0.42) {
        ctx!.beginPath();
        ring1.forEach(([x, y], i) => (i === 0 ? ctx!.moveTo(x, y) : ctx!.lineTo(x, y)));
        ctx!.closePath();
        ctx!.stroke();
      }
      if (crackProg > 0.7) {
        ctx!.globalAlpha = 0.78;
        ctx!.beginPath();
        ring2.forEach(([x, y], i) => (i === 0 ? ctx!.moveTo(x, y) : ctx!.lineTo(x, y)));
        ctx!.closePath();
        ctx!.stroke();
      }
      ctx!.restore();
    }

    if (elapsed >= 660) {
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i]!;
        if (elapsed < s.delay) continue;
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.34;
        s.rot += s.vrot;

        ctx!.save();
        ctx!.translate(s.cx + s.x, s.cy + s.y);
        ctx!.rotate(s.rot);
        ctx!.beginPath();
        s.pts.forEach(([px, py], idx) => {
          const lx = px - s.cx;
          const ly = py - s.cy;
          if (idx === 0) ctx!.moveTo(lx, ly);
          else ctx!.lineTo(lx, ly);
        });
        ctx!.closePath();

        ctx!.fillStyle = 'rgba(10, 11, 15, 0.95)';
        ctx!.fill();

        if (s.hasPrism) {
          const grad = ctx!.createLinearGradient(-40, -40, 40, 40);
          grad.addColorStop(0, 'rgba(255, 65, 40, 0.38)');
          grad.addColorStop(0.5, 'rgba(55, 210, 255, 0.28)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0.14)');
          ctx!.fillStyle = grad;
          ctx!.fill();
        }

        ctx!.strokeStyle = accent;
        ctx!.shadowColor = accent;
        ctx!.shadowBlur = 9;
        ctx!.lineWidth = 1.65;
        ctx!.stroke();
        ctx!.strokeStyle = 'rgba(255,255,255,0.62)';
        ctx!.shadowBlur = 0;
        ctx!.lineWidth = 0.7;
        ctx!.stroke();
        ctx!.restore();
      }

      for (let i = 0; i < dust.length; i++) {
        const d = dust[i]!;
        d.x += d.vx;
        d.y += d.vy;
        d.vy += 0.055;
        d.life = Math.max(0, 1 - (elapsed - 660) / 1250);
        ctx!.fillStyle = d.isWhite ? '#ffffff' : accent;
        ctx!.globalAlpha = d.life;
        ctx!.fillRect(d.x, d.y, d.size, d.size);
      }
      ctx!.globalAlpha = 1;
    }

    requestAnimationFrame(drawShatter);
  }

  requestAnimationFrame(drawShatter);
}

let summonHandler: (() => void) | null = null;

export function summonCrtGatekeeper(): void {
  summonHandler?.();
}

export function initCrtGatekeeper(): void {
  const gate = document.querySelector<HTMLElement>('[data-crt-gate]');
  const shatter = document.querySelector<HTMLElement>('[data-crt-shatter]');
  const shatterCanvas = shatter?.querySelector<HTMLCanvasElement>('[data-shatter-canvas]');
  const shatterErrors = shatter?.querySelector<HTMLElement>('[data-shatter-errors]');
  const canvas = gate?.querySelector<HTMLCanvasElement>('[data-crt-canvas]');
  const biosReadyEl = gate?.querySelector<HTMLElement>('[data-bios-ready]');
  const biosStartBtn = gate?.querySelector<HTMLButtonElement>('[data-bios-start]');
  const biosSkipBtn = gate?.querySelector<HTMLButtonElement>('[data-crt-skip]');
  const bugsCountEl = gate?.querySelector<HTMLElement>('[data-bugs-count]');
  const soundBtn = gate?.querySelector<HTMLButtonElement>('[data-crt-sound]');
  const replayBiosBtn = gate?.querySelector<HTMLButtonElement>('[data-crt-replay-bios]');
  const hoverEnterBtn = gate?.querySelector<HTMLButtonElement>('[data-hover-enter]');
  const enterAnchor = gate?.querySelector<HTMLElement>('[data-crt-anchor="enter"]');
  const biosAnchor = gate?.querySelector<HTMLElement>('[data-crt-anchor="bios"]');
  const soundAnchor = gate?.querySelector<HTMLElement>('[data-crt-anchor="sound"]');
  const bugsAnchor = gate?.querySelector<HTMLElement>('[data-crt-anchor="bugs"]');
  const hoverSfxEls = Array.from(gate?.querySelectorAll<HTMLElement>('[data-hover-sfx]') ?? []);
  const controlGroups = Array.from(gate?.querySelectorAll<HTMLElement>('[data-crt-controls]') ?? []);
  const enterBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-crt-enter]'));
  const summonBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-summon-gatekeeper]'));

  if (!gate || !canvas || !biosReadyEl) return;

  const audio = new GatekeeperAudio();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isHomePage = window.location.pathname === '/' || window.location.pathname === '/index.html';

  let activeMode: 'closed' | 'bios' | 'bios-booting' | 'scene' | 'exiting' = 'closed';
  let rafId: number | null = null;
  let idleTimer: number | null = null;
  let squashed = 0;

  let pointerX = 0;
  let pointerY = 0;
  let smoothX = 0;
  let smoothY = 0;

  // BIOS state
  let biosStartMs = 0;
  let biosBootStartMs = 0;
  let biosLinesShown = 0;
  let biosReadyShown = false;

  // Scene state: EXACT wall-clock 4.0s line-by-line flat stream -> EXACT 1.0s smooth rise!
  let sceneStartMs = 0;
  let sceneIsReturn = false;
  let streamRowProgress = 0;
  let lastBeepRow = -1;
  let riseScale = 0;
  let riseFinished = false;
  let controlsShown = false;

  let hoverEnter = false;
  let provokedUntil = 0;
  let currentJaw = 0;

  // ENTER cinematic state: zoom-talk -> JAWS BITE LUNGE & CHOMP -> full-screen text crumble -> crash console -> CRT dot!
  let exitStartMs = 0;
  let exitPhase: 'zoom-talk' | 'bite' | 'crumble' | 'console' | 'poweroff' = 'zoom-talk';
  let exitPhaseStartMs = 0;
  let biteChompPlayed = false;
  let exitPowerDownPlayed = false;
  const crumbleGlyphs: CrumbleGlyph[] = [];

  const bugs: CrawlingBug[] = [];
  const sparks: SquashSpark[] = [];
  const cursorTrail: TrailNode[] = [];
  const voidRifts: VoidRift[] = [];

  // Perpendicular distance from point (px, py) to segment (ax, ay)-(bx, by) for laser-line cursor hover trail
  function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    if (len2 < 0.001) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function evalLineTrailHeat(px: number, py: number, now: number): number {
    if (cursorTrail.length < 2) return 0;
    let best = 0;
    const maxLineWidth = 22;
    for (let i = 1; i < cursorTrail.length; i++) {
      const a = cursorTrail[i - 1]!;
      const b = cursorTrail[i]!;
      const age = now - b.born;
      if (age > 460) continue;
      const d = distToSegment(px, py, a.x, a.y, b.x, b.y);
      if (d < maxLineWidth) {
        const life = 1 - age / 460;
        const heat = (1 - d / maxLineWidth) * life;
        if (heat > best) best = heat;
      }
    }
    return best;
  }

  // Evaluates click-to-break void gap: snaps open a jagged black tear then immediately heals back!
  function evalVoidRift(
    px: number,
    py: number,
    now: number
  ): { hidden: boolean; rimGlow: number; dx: number; dy: number } {
    let rimGlow = 0;
    let dx = 0;
    let dy = 0;
    for (let i = 0; i < voidRifts.length; i++) {
      const rf = voidRifts[i]!;
      const age = now - rf.born;
      if (age > 680) continue;
      // Fast snap open (0..130ms) -> rapid elastic heal back (130..680ms)
      const openFactor =
        age < 130
          ? 1 - Math.pow(1 - age / 130, 3)
          : Math.pow(1 - (age - 130) / 550, 1.8);
      const curR = rf.maxR * openFactor;
      if (curR < 2) continue;

      const vx = px - rf.x;
      const vy = py - rf.y;
      const dist = Math.hypot(vx, vy);
      if (dist > curR + 34) continue;

      // Jagged angular fracture silhouette so the void gap looks broken, not a smooth circle
      const ang = Math.atan2(vy, vx);
      const jag = 1 + Math.sin(ang * 5 + rf.seed) * 0.16 + Math.cos(ang * 9 - rf.seed) * 0.1;
      const localR = curR * jag;

      if (dist < localR) {
        return { hidden: true, rimGlow: 0, dx: 0, dy: 0 };
      }
      if (dist < localR + 28) {
        const edge = 1 - (dist - localR) / 28;
        rimGlow = Math.max(rimGlow, edge);
        const push = edge * 14 * openFactor;
        const inv = 1 / Math.max(1, dist);
        dx += vx * inv * push;
        dy += vy * inv * push;
      }
    }
    return { hidden: false, rimGlow, dx, dy };
  }

  function spawnBugs(): void {
    bugs.length = 0;
    for (let i = 0; i < 5; i++) {
      bugs.push({
        u: (Math.random() - 0.5) * 1.5,
        v: (Math.random() - 0.5) * 1.35,
        angle: Math.random() * Math.PI * 2,
        legPhase: Math.random() * Math.PI * 2,
        sx: -100,
        sy: -100
      });
    }
  }

  function clearIdleTimer(): void {
    if (idleTimer !== null) {
      window.clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  function scheduleIdleTalk(): void {
    clearIdleTimer();
    if (activeMode !== 'scene') return;
    idleTimer = window.setTimeout(() => {
      if (activeMode === 'scene' && !audio.speaking) {
        audio.speak(pickLine(VOICE_LINES.idle), false, false, 6000);
        scheduleIdleTalk();
      }
    }, 12000);
  }

  function getAccentColor(): string {
    return getComputedStyle(document.documentElement).getPropertyValue('--accent-signal').trim() || '#e4e4e7';
  }

  function stopLoop(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function drawCrawlingBug(ctx: CanvasRenderingContext2D, bug: CrawlingBug, accent: string, scaleMul: number): void {
    ctx.save();
    ctx.translate(bug.sx, bug.sy);
    ctx.rotate(bug.angle + Math.PI / 2);
    ctx.scale(scaleMul, scaleMul);

    ctx.strokeStyle = accent;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = accent;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.ellipse(0, 1, 4.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -7, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-1.5, -9);
    ctx.lineTo(-4.5, -13);
    ctx.moveTo(1.5, -9);
    ctx.lineTo(4.5, -13);
    ctx.stroke();

    const wiggle = Math.sin(bug.legPhase) * 2.4;
    for (let i = -1; i <= 1; i++) {
      const ly = i * 4.2;
      const w = i % 2 === 0 ? wiggle : -wiggle;
      ctx.beginPath();
      ctx.moveTo(-4, ly);
      ctx.lineTo(-10.5, ly - 1.5 + w);
      ctx.moveTo(4, ly);
      ctx.lineTo(10.5, ly - 1.5 - w);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawCrtStatic(ctx: CanvasRenderingContext2D, width: number, height: number, accent: string, intensity: number): void {
    const count = Math.floor(((width * height) / 140) * intensity);
    ctx.fillStyle = accent;
    for (let i = 0; i < count; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      ctx.globalAlpha = Math.random() * 0.45 * intensity;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function renderCurvedBios(
    ctx: CanvasRenderingContext2D,
    now: number,
    width: number,
    height: number,
    accent: string
  ): void {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const halfW = width * 0.54;
    const halfH = height * 0.54;
    const fontSize = Math.max(12, Math.min(18, width * 0.0135));

    ctx.fillStyle = '#050507';
    ctx.fillRect(0, 0, width, height);

    const isBooting = activeMode === 'bios-booting';
    const bootElapsed = isBooting ? now - biosBootStartMs : 0;

    if (isBooting && bootElapsed >= 560) {
      drawCrtStatic(ctx, width, height, accent, 1.0);
      if (bootElapsed >= 860) {
        enterSceneMode(false);
      }
      return;
    }

    const elapsed = now - biosStartMs;
    const totalStaticLines = BIOS_SCREEN_LINES.length;
    const lineDuration = 310; // deliberate, readable retro BIOS typing speed
    const currentLineIdx = Math.min(totalStaticLines, Math.floor(elapsed / lineDuration));

    if (currentLineIdx > biosLinesShown && currentLineIdx <= totalStaticLines) {
      biosLinesShown = currentLineIdx;
      audio.blip(300 + currentLineIdx * 34, 0.03, 'square', 0.025);
    }

    if (currentLineIdx >= totalStaticLines && !biosReadyShown && !isBooting) {
      biosReadyShown = true;
      biosReadyEl!.hidden = false;
      biosStartBtn?.focus();
    }

    const linesToRender: Array<{ text: string; isBoot?: boolean; isTitle?: boolean; isReady?: boolean }> = [];

    for (let i = 0; i < totalStaticLines; i++) {
      const full = BIOS_SCREEN_LINES[i]!;
      if (i < currentLineIdx) {
        linesToRender.push({
          text: full,
          isTitle: i === 0,
          isReady: i === totalStaticLines - 1
        });
      } else if (i === currentLineIdx && !isBooting) {
        const frac = (elapsed - i * lineDuration) / lineDuration;
        const chars = Math.max(1, Math.floor(frac * full.length));
        linesToRender.push({
          text: full.slice(0, chars) + '█',
          isTitle: i === 0,
          isReady: i === totalStaticLines - 1
        });
      }
    }

    if (isBooting) {
      const bootCount = Math.min(BIOS_BOOT_LINES.length, Math.floor(bootElapsed / 160) + 1);
      for (let b = 0; b < bootCount; b++) {
        linesToRender.push({ text: BIOS_BOOT_LINES[b]!, isBoot: true });
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxCols = 56;
    const startV = -0.62;
    const rowStepV = 0.088;

    for (let r = 0; r < linesToRender.length; r++) {
      const row = linesToRender[r]!;
      const vn = startV + r * rowStepV;
      const str = row.text;

      for (let c = 0; c < str.length; c++) {
        const ch = str[c]!;
        if (ch === ' ') continue;
        const un = -0.62 + (c / maxCols) * 1.24;
        const p = projectOnCurvedCrt(un, vn, row.isTitle || row.isReady ? 0.14 : 0.04, smoothX, smoothY, 1, cx, cy, halfW, halfH);

        ctx.save();
        ctx.translate(p.sx, p.sy);
        ctx.rotate(p.angle);
        ctx.font = `${row.isTitle || row.isReady ? 700 : 500} ${(fontSize * p.persp).toFixed(1)}px "JetBrains Mono", monospace`;

        if (row.isBoot) {
          ctx.fillStyle = '#34ff77';
          ctx.shadowColor = '#22ff66';
          ctx.shadowBlur = 10;
        } else if (row.isTitle || row.isReady) {
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = accent;
          ctx.shadowBlur = 14;
        } else {
          ctx.fillStyle = accent;
          ctx.shadowColor = accent;
          ctx.shadowBlur = 6;
        }

        ctx.fillText(ch, 0, 0);
        ctx.restore();
      }
    }

    if (biosReadyShown && !isBooting) {
      const bp = projectOnCurvedCrt(0, 0.62, 0.18, smoothX, smoothY, 1, cx, cy, halfW, halfH);
      biosReadyEl!.style.transform = `translate3d(${bp.sx.toFixed(1)}px, ${bp.sy.toFixed(1)}px, 0) translate(-50%, -50%) perspective(900px) rotateX(${(-6 + smoothY * 8).toFixed(1)}deg) rotateY(${(-smoothX * 10).toFixed(1)}deg)`;
    }
  }

  function startUnifiedLoop(): void {
    const ctx = canvas!.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let cols = 108;
    let rows = 48;
    let charGrid: string[] = [];

    function rebuildGrid(): void {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas!.clientWidth || window.innerWidth;
      height = canvas!.clientHeight || window.innerHeight;
      canvas!.width = Math.floor(width * dpr);
      canvas!.height = Math.floor(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      // High-density wall-to-wall matrix packing tightly into every corner (matches shvgvn.com!)
      cols = Math.max(84, Math.min(136, Math.floor(width / 11)));
      rows = Math.max(40, Math.min(58, Math.floor(height / 15.5)));
      charGrid = Array.from({ length: cols * rows }, () =>
        ASCII_POOL[Math.floor(Math.random() * ASCII_POOL.length)]!
      );

      if (bugs.length === 0) spawnBugs();
    }

    rebuildGrid();
    const onResize = () => rebuildGrid();
    window.addEventListener('resize', onResize, { passive: true });

    // Snapshot EVERY visible ASCII character on the entire screen into crumbling debris (media_1798675805205_8f8e985a.jpg!)
    function triggerFullScreenCrumble(
      now: number,
      curZoom: number,
      camX: number,
      camY: number,
      cx: number,
      cy: number,
      halfW: number,
      halfH: number,
      baseFontSize: number,
      t: number
    ): void {
      crumbleGlyphs.length = 0;
      for (let r = 0; r < rows; r++) {
        const vn = -1.32 + (r / (rows - 1)) * 2.64;
        for (let c = 0; c < cols; c++) {
          const un = -1.32 + (c / (cols - 1)) * 2.64;
          const { height: relief, isEye } = evalCrtRelief(
            un - camX * 0.04,
            vn - camY * 0.03,
            t,
            currentJaw,
            1
          );
          const proj = projectOnCurvedCrt(un, vn, relief, camX, camY, curZoom, cx, cy, halfW, halfH);
          // Skip offscreen overscan glyphs to keep 60fps silky smooth
          if (proj.sx < -40 || proj.sx > width + 40 || proj.sy < -40 || proj.sy > height + 40) continue;
          const ch = charGrid[r * cols + c]!;
          const ang = Math.atan2(proj.sy - cy, proj.sx - cx) + (Math.random() - 0.5) * 1.1;
          const spd = 0.6 + Math.random() * 4.2;
          crumbleGlyphs.push({
            x: proj.sx,
            y: proj.sy,
            vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 2.4,
            vy: Math.sin(ang) * spd - 0.8 + Math.random() * 2.6,
            rot: proj.angle,
            vrot: (Math.random() - 0.5) * 0.14,
            char: ch,
            size: baseFontSize * proj.persp * (relief > 0.1 ? 1.08 : 1),
            alpha: isEye ? 1 : 0.45 + relief * 0.55,
            isEye,
            delay: Math.random() * 240
          });
        }
      }
      exitPhase = 'crumble';
      exitPhaseStartMs = now;
      audio.crumbleSound();
    }

    function drawFrame(now: number): void {
      if (activeMode === 'closed') {
        window.removeEventListener('resize', onResize);
        return;
      }

      smoothX += (pointerX - smoothX) * 0.08;
      smoothY += (pointerY - smoothY) * 0.08;
      const accent = getAccentColor();

      if (activeMode === 'bios' || activeMode === 'bios-booting') {
        renderCurvedBios(ctx!, now, width, height, accent);
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const t = (now - sceneStartMs) * 0.001;
      const cx = width * 0.5;
      const cy = height * 0.5;
      // Wide overscan halfW / halfH + tight font sizing so ASCII fills 100% of every corner!
      const halfW = width * 0.56;
      const halfH = height * 0.58;
      const baseFontSize = Math.max(11, Math.min(14.5, (width / cols) * 1.56));

      // ================================================================
      // ENTER EXIT PHASES C, D, E (CRUMBLE -> CONSOLE -> POWEROFF)
      // ================================================================
      if (activeMode === 'exiting' && exitPhase !== 'zoom-talk' && exitPhase !== 'bite') {
        const pe = now - exitPhaseStartMs;

        // Phase D: CRT Horizontal Beam -> Glowing Center Phosphor Dot -> Fade to Portfolio
        if (exitPhase === 'poweroff') {
          if (!exitPowerDownPlayed) {
            exitPowerDownPlayed = true;
            audio.powerDown();
          }
          if (pe >= 950) {
            window.removeEventListener('resize', onResize);
            finishCloseGate();
            return;
          }
          const p = pe / 950;
          ctx!.fillStyle = '#000000';
          ctx!.fillRect(0, 0, width, height);

          ctx!.save();
          ctx!.translate(width * 0.14, height * 0.4);
          ctx!.rotate(-0.04);
          ctx!.font = '600 18px "JetBrains Mono", monospace';
          ctx!.fillStyle = `rgba(180, 28, 28, ${Math.max(0, 0.35 - p * 0.35).toFixed(3)})`;
          EXIT_CRASH_LINES.forEach((ln, idx) => ctx!.fillText(ln, 0, idx * 28));
          ctx!.restore();

          if (p < 0.34) {
            const bp = p / 0.34;
            const beamW = width * (1 - bp * 0.72);
            const beamH = Math.max(2, 18 * (1 - bp));
            const grad = ctx!.createLinearGradient(cx - beamW / 2, cy, cx + beamW / 2, cy);
            grad.addColorStop(0, 'rgba(255,255,255,0)');
            grad.addColorStop(0.5, 'rgba(255,244,230,0.98)');
            grad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx!.fillStyle = grad;
            ctx!.shadowColor = '#ffe6cc';
            ctx!.shadowBlur = 32;
            ctx!.fillRect(cx - beamW / 2, cy - beamH / 2, beamW, beamH);
            ctx!.shadowBlur = 0;
          } else {
            const dp = (p - 0.34) / 0.66;
            const radius = Math.max(1, 95 * (1 - dp * 0.85));
            const alpha = Math.max(0, 1 - dp * 1.15);
            const rad = ctx!.createRadialGradient(cx, cy, 1, cx, cy, radius);
            rad.addColorStop(0, `rgba(255, 245, 232, ${alpha.toFixed(3)})`);
            rad.addColorStop(0.22, `rgba(235, 200, 165, ${(alpha * 0.55).toFixed(3)})`);
            rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx!.fillStyle = rad;
            ctx!.beginPath();
            ctx!.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx!.fill();
          }

          rafId = requestAnimationFrame(drawFrame);
          return;
        }

        // Phase C: Noisy CRT Static + Angled RGB Chromatic Crash Console
        if (exitPhase === 'console') {
          if (pe >= 1450) {
            exitPhase = 'poweroff';
            exitPhaseStartMs = now;
            rafId = requestAnimationFrame(drawFrame);
            return;
          }
          ctx!.fillStyle = '#060506';
          ctx!.fillRect(0, 0, width, height);
          drawCrtStatic(ctx!, width, height, accent, 1.0);

          const linesToShow = Math.min(EXIT_CRASH_LINES.length, Math.floor(pe / 195) + 1);
          ctx!.save();
          ctx!.translate(width * 0.12, height * 0.38);
          ctx!.rotate(-0.035);
          ctx!.font = '700 20px "JetBrains Mono", monospace';
          ctx!.textAlign = 'left';
          ctx!.textBaseline = 'middle';

          for (let i = 0; i < linesToShow; i++) {
            const line = EXIT_CRASH_LINES[i]!;
            const y = i * 31;
            const isLast = i === EXIT_CRASH_LINES.length - 1;
            ctx!.fillStyle = 'rgba(0, 230, 255, 0.72)';
            ctx!.fillText(line, -5, y);
            ctx!.fillStyle = 'rgba(255, 220, 40, 0.78)';
            ctx!.fillText(line, 5, y);
            ctx!.fillStyle = '#ff2222';
            ctx!.shadowColor = '#ff1a1a';
            ctx!.shadowBlur = 12;
            ctx!.fillText(line, 0, y);
            ctx!.shadowBlur = 0;

            if (isLast && Math.floor(pe / 160) % 2 === 0) {
              const tw = ctx!.measureText(line).width;
              ctx!.fillStyle = '#ff2222';
              ctx!.fillRect(tw + 8, y - 10, 12, 20);
            }
          }
          ctx!.restore();

          rafId = requestAnimationFrame(drawFrame);
          return;
        }

        // Phase B: ENTIRE SCREEN TEXT CRUMBLES & FALLS APART WHILE RED EYES LINGER (media_1798675805205_8f8e985a.jpg!)
        if (exitPhase === 'crumble') {
          if (pe >= 1450) {
            exitPhase = 'console';
            exitPhaseStartMs = now;
            audio.staticBurst(0.35, 0.08);
            rafId = requestAnimationFrame(drawFrame);
            return;
          }
          const dp = pe / 1450;
          ctx!.fillStyle = '#040406';
          ctx!.fillRect(0, 0, width, height);
          drawCrtStatic(ctx!, width, height, accent, 0.35 + dp * 0.55);

          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          for (let i = 0; i < crumbleGlyphs.length; i++) {
            const g = crumbleGlyphs[i]!;
            if (!g.isEye && pe >= g.delay) {
              g.x += g.vx;
              g.y += g.vy;
              g.vy += 0.16; // crumbling gravity drop!
              g.rot += g.vrot;
            }
            ctx!.save();
            ctx!.translate(g.x, g.y);
            ctx!.rotate(g.rot);
            ctx!.font = `700 ${g.size.toFixed(1)}px "JetBrains Mono", monospace`;
            if (g.isEye) {
              // Haunting red block eyes remain glowing in center as text crumbles around them
              ctx!.globalAlpha = Math.max(0, 1 - Math.max(0, dp - 0.62) * 2.8);
              ctx!.fillStyle = '#ff1c1c';
              ctx!.shadowColor = '#ff1c1c';
              ctx!.shadowBlur = 24;
              ctx!.fillText('█', 0, 0);
            } else {
              ctx!.globalAlpha = Math.max(0, g.alpha * (1 - dp * 0.72));
              ctx!.fillStyle = accent;
              ctx!.fillText(g.char, 0, 0);
            }
            ctx!.restore();
          }
          ctx!.shadowBlur = 0;
          ctx!.globalAlpha = 1;

          rafId = requestAnimationFrame(drawFrame);
          return;
        }
      }

      // ================================================================
      // SCENE STREAM -> RISE -> ENTER ZOOM+TALK -> JAWS LUNGE & BITE!
      // ================================================================
      const isExitingZoom = activeMode === 'exiting' && (exitPhase === 'zoom-talk' || exitPhase === 'bite');
      const isBiting = activeMode === 'exiting' && exitPhase === 'bite';
      const biteElapsed = isBiting ? now - exitPhaseStartMs : 0;
      const biteP = isBiting ? Math.min(1, biteElapsed / 680) : 0;

      const zoomElapsed = isExitingZoom ? now - exitStartMs : 0;
      const zoomProg = isExitingZoom ? Math.min(1, zoomElapsed / 1600) : 0;
      let curZoom = 1 + zoomProg * 0.72;
      if (isBiting) {
        // Dramatic Jaws lunge straight into your face as jaws open wide, then violent chomp!
        const lunge = biteP < 0.52 ? biteP / 0.52 : 1;
        curZoom = 1.72 + lunge * 1.15;
      }

      if (!isExitingZoom) {
        const sceneElapsed = now - sceneStartMs;
        const STREAM_MS = 4000; // EXACT 4.0 seconds line-by-line regardless of monitor refresh rate!
        const RISE_MS = 1000;   // EXACT 1.0 second rise from the flat ASCII text!

        if (sceneElapsed < STREAM_MS) {
          streamRowProgress = (sceneElapsed / STREAM_MS) * rows;
          const curRow = Math.floor(streamRowProgress);
          if (curRow > lastBeepRow && curRow % 2 === 0) {
            lastBeepRow = curRow;
            audio.streamTick(curRow);
          }
          riseScale = 0;
        } else if (sceneElapsed < STREAM_MS + RISE_MS) {
          streamRowProgress = rows;
          if (riseScale === 0) {
            audio.riseSwell();
          }
          const rp = (sceneElapsed - STREAM_MS) / RISE_MS;
          riseScale = 1 - Math.pow(1 - rp, 3);
          if (rp >= 0.45 && !controlsShown) {
            controlsShown = true;
            controlGroups.forEach((el) => (el.hidden = false));
          }
        } else {
          streamRowProgress = rows;
          riseScale = 1;
          if (!controlsShown) {
            controlsShown = true;
            controlGroups.forEach((el) => (el.hidden = false));
          }
          if (!riseFinished) {
            riseFinished = true;
            audio.speak(sceneIsReturn ? VOICE_LINES.greet[1]! : VOICE_LINES.greet[0]!, false, false, 0);
            scheduleIdleTalk();
          }
        }
      } else {
        riseScale = 1;
      }

      const isProvoked = now < provokedUntil || isExitingZoom;
      let targetJaw = 0;
      if (isBiting) {
        if (biteP < 0.52) {
          // Jaws hinge WIDE OPEN showing huge razor serrated shark teeth!
          targetJaw = 0.65 + (biteP / 0.52) * 0.9;
        } else {
          // VIOLENT CHOMP SHUT!
          if (!biteChompPlayed) {
            biteChompPlayed = true;
            audio.biteChomp();
            document.body.classList.add('crt-shaking');
            window.setTimeout(() => document.body.classList.remove('crt-shaking'), 360);
          }
          const snap = (biteP - 0.52) / 0.22;
          targetJaw = Math.max(0.02, 1.55 * (1 - Math.min(1, snap)));
        }
      } else if (isExitingZoom && audio.speaking) {
        const syllable = Math.abs(Math.sin(t * 15) * Math.cos(t * 6.8));
        targetJaw = 0.38 + syllable * 0.68;
      } else if (isExitingZoom) {
        targetJaw = 0.45 + Math.sin(t * 18) * 0.22;
      } else if (now < provokedUntil) {
        targetJaw = 0.96 + Math.sin(t * 28) * 0.08;
      } else if (audio.speaking) {
        const syllable = Math.abs(Math.sin(t * 14.5) * Math.cos(t * 6.3));
        targetJaw = (0.28 + syllable * 0.72) * audio.speakIntensity;
      }
      currentJaw += (targetJaw - currentJaw) * (isBiting ? 0.48 : 0.28);

      const eyesAngry = isProvoked || hoverEnter || audio.speaking;

      const flips = Math.floor(charGrid.length * 0.018);
      for (let f = 0; f < flips; f++) {
        const idx = Math.floor(Math.random() * charGrid.length);
        charGrid[idx] = ASCII_POOL[Math.floor(Math.random() * ASCII_POOL.length)]!;
      }

      ctx!.fillStyle = '#040406';
      ctx!.fillRect(0, 0, width, height);

      const camX = isExitingZoom ? smoothX * 0.2 : smoothX;
      const camY = isExitingZoom ? smoothY * 0.2 : smoothY;

      // Bolt transparent-chrome phosphor labels/icons squarely inside the canvas-carved 3D ASCII windows!
      if (controlsShown && !isExitingZoom) {
        const rotX = (-2 + smoothY * 5).toFixed(1);
        const s = Math.min(1, riseScale).toFixed(3);
        const placeCutout = (el: HTMLElement | null | undefined, u: number, v: number, baseRotY: number) => {
          if (!el) return;
          const p = projectOnCurvedCrt(u, v, 0.85 * riseScale, camX, camY, curZoom, cx, cy, halfW, halfH);
          const rotY = (baseRotY - smoothX * 8).toFixed(1);
          el.style.transform = `translate3d(${p.sx.toFixed(1)}px, ${p.sy.toFixed(1)}px, 0) translate(-50%, -50%) perspective(900px) rotateY(${rotY}deg) rotateX(${rotX}deg) rotate(${(p.angle * 0.45).toFixed(3)}rad) scale(${s})`;
        };

        placeCutout(enterAnchor, -0.39, 0.08, 14);
        placeCutout(biosAnchor, 0.32, 0.08, -10);
        placeCutout(soundAnchor, 0.405, 0.08, -13);
        placeCutout(bugsAnchor, 0.49, 0.08, -16);
      }

      ctx!.textAlign = 'center';
      ctx!.textBaseline = 'middle';

      const maxRow = isExitingZoom ? rows : Math.floor(streamRowProgress);
      const raisedCells: Array<{
        sx: number;
        sy: number;
        ch: string;
        h: number;
        persp: number;
        angle: number;
        isEye: boolean;
        isDarkDetail: boolean;
        isMouthHole: boolean;
        isTooth: boolean;
        isGum: boolean;
        isCheekGlow: boolean;
      }> = [];

      // Prune expired cursor trail segments (>480ms) & healed click void rifts (>700ms)
      while (cursorTrail.length > 0 && now - cursorTrail[0]!.born > 480) {
        cursorTrail.shift();
      }
      for (let i = voidRifts.length - 1; i >= 0; i--) {
        if (now - voidRifts[i]!.born > 700) voidRifts.splice(i, 1);
      }

      for (let r = 0; r < maxRow; r++) {
        const vn = -1.32 + (r / (rows - 1)) * 2.64;
        const isCursorRow = !isExitingZoom && r === maxRow - 1 && maxRow < rows;
        const rowColLimit = isCursorRow
          ? Math.floor((streamRowProgress - Math.floor(streamRowProgress)) * cols)
          : cols;

        for (let c = 0; c < rowColLimit; c++) {
          const un = -1.32 + (c / (cols - 1)) * 2.64;

          const { height: relief, isEye, isDarkDetail, isMouthHole, isTooth, isGum, isCheekGlow } = evalCrtRelief(
            un - camX * 0.04,
            vn - camY * 0.03,
            t,
            currentJaw,
            riseScale
          );

          const proj = projectOnCurvedCrt(un, vn, relief, camX, camY, curZoom, cx, cy, halfW, halfH);
          if (proj.sx < -22 || proj.sx > width + 22 || proj.sy < -22 || proj.sy > height + 22) continue;

          // Check click-to-break void gap on background text (leaves a jagged void hole that heals back!)
          const rift = !isExitingZoom && voidRifts.length > 0 ? evalVoidRift(proj.sx, proj.sy, now) : null;
          if (rift?.hidden && relief <= 0.06 && !isEye && !isTooth && !isGum) continue;

          const ch = charGrid[r * cols + c]!;

          if (isCursorRow && c >= rowColLimit - 5) {
            ctx!.save();
            ctx!.translate(proj.sx, proj.sy);
            ctx!.rotate(proj.angle);
            ctx!.font = `600 ${(baseFontSize * proj.persp).toFixed(1)}px "JetBrains Mono", monospace`;
            ctx!.fillStyle = '#ffffff';
            ctx!.shadowColor = accent;
            ctx!.shadowBlur = 16;
            ctx!.globalAlpha = 1;
            ctx!.fillText('█', 0, 0);
            ctx!.restore();
            continue;
          }

          if (relief > 0.06 || isEye || isDarkDetail || isMouthHole || isTooth || isGum) {
            raisedCells.push({
              sx: proj.sx + (rift?.dx ?? 0),
              sy: proj.sy + (rift?.dy ?? 0),
              ch,
              h: relief,
              persp: proj.persp,
              angle: proj.angle,
              isEye,
              isDarkDetail,
              isMouthHole,
              isTooth,
              isGum,
              isCheekGlow
            });
          } else {
            const r2 = un * un + vn * vn;
            const edgeFade = Math.max(0.32, 0.72 - r2 * 0.14);
            const scanWave = Math.sin(r * 0.24 - t * 2.1 + c * 0.06) * 0.07;

            // Razor-thin glowing LINE ribbon trail wherever the cursor glides (no round circle!)
            const lineHeat = !isExitingZoom ? evalLineTrailHeat(proj.sx, proj.sy, now) : 0;

            ctx!.save();
            ctx!.translate(proj.sx + (rift?.dx ?? 0), proj.sy + (rift?.dy ?? 0));
            ctx!.rotate(proj.angle);
            ctx!.font = `500 ${(baseFontSize * proj.persp).toFixed(1)}px "JetBrains Mono", monospace`;

            if (rift && rift.rimGlow > 0.08) {
              // Fractured void-gap rim sparks white-hot / crimson as it heals back!
              ctx!.fillStyle = rift.rimGlow > 0.55 ? '#ffffff' : '#ff2424';
              ctx!.shadowColor = '#ff2020';
              ctx!.shadowBlur = 14 * rift.rimGlow;
              ctx!.globalAlpha = 0.96;
            } else if (lineHeat > 0.05) {
              const isNearEnterSide = hoverEnter || (pointerX < -0.18 && Math.abs(pointerY - 0.08) < 0.28);
              ctx!.fillStyle = isNearEnterSide ? '#22ff66' : '#ff2424';
              ctx!.shadowColor = isNearEnterSide ? '#22ff66' : '#ff1e1e';
              ctx!.shadowBlur = 12 * lineHeat;
              ctx!.globalAlpha = Math.min(1, edgeFade + lineHeat * 0.78);
            } else {
              if (r2 > 0.85) {
                ctx!.fillStyle = 'rgba(255, 60, 60, 0.22)';
                ctx!.globalAlpha = Math.max(0.06, (edgeFade + scanWave) * 0.55);
                ctx!.fillText(ch, 1.3, 0);
              }
              ctx!.fillStyle = accent;
              ctx!.globalAlpha = Math.max(0.1, edgeFade + scanWave);
            }

            ctx!.fillText(ch, 0, 0);
            ctx!.restore();
          }
        }
      }

      // Pass 2: Cast deep dark 3D shadow behind rising Hammerhead & snug button pedestals
      if (raisedCells.length > 0) {
        ctx!.globalAlpha = 0.88 * Math.min(1, riseScale);
        ctx!.fillStyle = '#020204';
        for (let i = 0; i < raisedCells.length; i++) {
          const cell = raisedCells[i]!;
          if (cell.h > 0.16 || cell.isMouthHole) {
            ctx!.beginPath();
            ctx!.arc(cell.sx + 5, cell.sy + 6, baseFontSize * cell.persp * 0.72, 0, Math.PI * 2);
            ctx!.fill();
          }
        }
      }

      // Draw rising sculpted 3D Great White Shark (with dark crimson-lit gullet & razor fangs)
      for (let i = 0; i < raisedCells.length; i++) {
        const cell = raisedCells[i]!;
        const lineHeat = !isExitingZoom ? evalLineTrailHeat(cell.sx, cell.sy, now) : 0;

        ctx!.save();
        ctx!.translate(cell.sx, cell.sy);
        ctx!.rotate(cell.angle * 0.6);
        ctx!.font = `600 ${(baseFontSize * cell.persp * 1.06).toFixed(1)}px "JetBrains Mono", monospace`;

        if (cell.isMouthHole) {
          // Ominous dark blood-crimson pulsing throat abyss inside the snarling jaws
          const throatPulse = 0.26 + Math.sin(t * 4.2) * 0.08 + (isBiting ? 0.35 : 0);
          ctx!.globalAlpha = throatPulse;
          ctx!.fillStyle = '#7a0606';
          ctx!.fillText(cell.ch, 0, 0);
          ctx!.restore();
          continue;
        }

        if (cell.isDarkDetail) {
          // Deep pitch-black hollow orbital eye sockets, nostrils, battle scar & gill slashes
          ctx!.globalAlpha = 0.14;
          ctx!.fillStyle = '#040507';
          ctx!.fillText(cell.ch, 0, 0);
          ctx!.restore();
          continue;
        }

        if (cell.isTooth) {
          // Long jagged gleaming white & blood-rimmed Great White fangs!
          ctx!.globalAlpha = 1;
          ctx!.fillStyle = '#ffffff';
          ctx!.shadowColor = isBiting || currentJaw > 0.2 ? '#ff1818' : '#ffd0d0';
          ctx!.shadowBlur = isBiting ? 22 : 12;
          ctx!.fillText(cell.sy < cy + 8 ? 'V' : 'A', 0, 0);
          ctx!.restore();
          continue;
        }

        if (cell.isEye) {
          // Piercing razor-thin slanted blood-red predator eyes glaring out of dark sockets
          ctx!.globalAlpha = 1;
          ctx!.fillStyle = '#ff1414';
          ctx!.shadowColor = '#ff0a0a';
          ctx!.shadowBlur = eyesAngry ? 26 : 16;
          ctx!.fillText('█', 0, 0);
          ctx!.fillStyle = '#fff0f0';
          ctx!.shadowBlur = 4;
          ctx!.fillText('▪', 0, 0);
          ctx!.restore();
          continue;
        }

        if (cell.isGum) {
          ctx!.globalAlpha = currentJaw > 0.12 || isBiting ? 0.96 : 0.78;
          ctx!.fillStyle = '#cf1414';
          ctx!.shadowColor = '#ff1010';
          ctx!.shadowBlur = currentJaw > 0.12 || isBiting ? 14 : 7;
          ctx!.fillText(cell.ch, 0, 0);
          ctx!.restore();
          continue;
        }

        if (cell.isCheekGlow) {
          ctx!.globalAlpha = 0.86;
          ctx!.fillStyle = '#ff3b2a';
          ctx!.shadowColor = '#ff2020';
          ctx!.shadowBlur = 8;
          ctx!.fillText(cell.ch, 0, 0);
          ctx!.restore();
          continue;
        }

        if (lineHeat > 0.22) {
          ctx!.globalAlpha = 0.96;
          ctx!.fillStyle = '#ff2424';
          ctx!.shadowColor = '#ff1a1a';
          ctx!.shadowBlur = 12;
        } else {
          ctx!.globalAlpha = 0.42 + cell.h * 0.58;
          ctx!.fillStyle = cell.h > 0.82 ? '#ffffff' : accent;
          ctx!.shadowColor = accent;
          ctx!.shadowBlur = cell.h > 0.65 ? 10 : 3;
        }
        ctx!.fillText(cell.ch, 0, 0);
        ctx!.restore();
      }
      ctx!.shadowBlur = 0;
      ctx!.globalAlpha = 1;

      // ================================================================
      // INDIVIDUAL 3D EXTRUDED ASCII KEYCAP BLOCKS WITH REAL DEPTH & KEYBOARD GAPS
      // Left: ENTER  |  Right: 3 separate extruded 3D ASCII keys (BIOS [gap] Speaker [gap] Bug)
      // ================================================================
      if (controlsShown && !isExitingZoom) {
        const draw3dAsciiKey = (
          uCenter: number,
          vCenter: number,
          boxW: number,
          boxH: number,
          color: string,
          hot: boolean,
          seedOffset: number
        ) => {
          const p = projectOnCurvedCrt(uCenter, vCenter, 0.85 * riseScale, camX, camY, curZoom, cx, cy, halfW, halfH);
          const sc = Math.min(1, riseScale);
          const w = boxW * sc;
          const h = boxH * sc;
          // Real 3D extruded sidewall depth shifting smoothly with mouse parallax!
          const dxDepth = (-uCenter * 11 - smoothX * 8) * sc;
          const dyDepth = (9 - smoothY * 5) * sc;

          ctx!.save();
          ctx!.translate(p.sx, p.sy);
          ctx!.rotate(p.angle * 0.45);

          // 1. Deep cast 3D shadow on the CRT wall behind the extruded key block
          ctx!.fillStyle = 'rgba(0, 0, 0, 0.94)';
          ctx!.shadowColor = 'rgba(0, 0, 0, 0.98)';
          ctx!.shadowBlur = 18;
          ctx!.fillRect(-w / 2 + dxDepth * 1.45, -h / 2 + dyDepth * 1.45, w, h);
          ctx!.shadowBlur = 0;

          // 2. Extruded 3D Sidewall & Bottom Skirt Polygons (creates unmistakable physical 3D keycap depth!)
          // Bottom 3D bevel face
          ctx!.beginPath();
          ctx!.moveTo(-w / 2, h / 2);
          ctx!.lineTo(w / 2, h / 2);
          ctx!.lineTo(w / 2 + dxDepth, h / 2 + dyDepth);
          ctx!.lineTo(-w / 2 + dxDepth, h / 2 + dyDepth);
          ctx!.closePath();
          ctx!.fillStyle = color;
          ctx!.globalAlpha = hot ? 0.34 : 0.2;
          ctx!.fill();

          // Lateral 3D extruded sidewall (left or right depending on perspective angle)
          const sideX = dxDepth >= 0 ? w / 2 : -w / 2;
          ctx!.beginPath();
          ctx!.moveTo(sideX, -h / 2);
          ctx!.lineTo(sideX, h / 2);
          ctx!.lineTo(sideX + dxDepth, h / 2 + dyDepth);
          ctx!.lineTo(sideX + dxDepth, -h / 2 + dyDepth);
          ctx!.closePath();
          ctx!.fillStyle = color;
          ctx!.globalAlpha = hot ? 0.26 : 0.14;
          ctx!.fill();

          // 3. Recessed Pitch-Black CRT Key Face
          ctx!.globalAlpha = 1;
          ctx!.fillStyle = 'rgba(3, 4, 6, 0.96)';
          ctx!.fillRect(-w / 2, -h / 2, w, h);
          ctx!.fillStyle = color;
          ctx!.globalAlpha = hot ? 0.16 : 0.06;
          ctx!.fillRect(-w / 2, -h / 2, w, h);

          // 4. Blazing 3D Foreshortened Glowing ASCII Ledges wrapping top, bottom, and sidewalls
          ctx!.textAlign = 'center';
          ctx!.textBaseline = 'middle';
          const charW = 8.4;
          const topCols = Math.max(4, Math.floor((w + 10) / charW));
          ctx!.fillStyle = color;
          ctx!.shadowColor = color;
          ctx!.shadowBlur = hot ? 18 : 11;

          // Bright Top ASCII Ledge
          ctx!.save();
          ctx!.translate(0, -h / 2 - 5.5);
          ctx!.scale(1, 0.68);
          ctx!.font = '700 13px "JetBrains Mono", monospace';
          ctx!.globalAlpha = hot ? 1 : 0.95;
          for (let i = 0; i < topCols; i++) {
            const gx = -((topCols - 1) * charW) / 2 + i * charW;
            const ch = charGrid[(seedOffset + i * 7) % charGrid.length]!;
            ctx!.fillText(ch, gx, 0);
          }
          ctx!.restore();

          // Shifted Bottom 3D Extruded ASCII Ledge (follows dyDepth for true 3D relief!)
          ctx!.save();
          ctx!.translate(dxDepth * 0.45, h / 2 + dyDepth * 0.65);
          ctx!.scale(1, 0.68);
          ctx!.font = '700 13px "JetBrains Mono", monospace';
          ctx!.globalAlpha = hot ? 0.94 : 0.82;
          for (let i = 0; i < topCols; i++) {
            const gx = -((topCols - 1) * charW) / 2 + i * charW;
            const ch = charGrid[(seedOffset + 131 + i * 11) % charGrid.length]!;
            ctx!.fillText(ch, gx, 0);
          }
          ctx!.restore();

          // Left & Right Glowing Vertical ASCII Sidewalls
          ctx!.font = '700 12px "JetBrains Mono", monospace';
          ctx!.globalAlpha = hot ? 0.96 : 0.86;
          const sideRows = 4;
          const rowStep = h / sideRows;
          for (const sx of [-w / 2 - 5, w / 2 + 5]) {
            for (let ri = 0; ri < sideRows; ri++) {
              const gy = -h / 2 + rowStep * (ri + 0.5);
              const ch = charGrid[(seedOffset + (sx > 0 ? 41 : 13) + ri * 19) % charGrid.length]!;
              ctx!.fillText(ch, sx, gy);
            }
          }

          ctx!.restore();
        };

        // Left: Extruded 3D Neon-Green ENTER Key Block
        draw3dAsciiKey(-0.39, 0.08, 148, 52, '#34ff77', hoverEnter, 17);

        // Right: 3 SEPARATE Extruded 3D Accent Key Blocks with tight keyboard-cap gaps (0.32 / 0.405 / 0.49)!
        draw3dAsciiKey(0.32, 0.08, 58, 54, accent, false, 97);
        draw3dAsciiKey(0.405, 0.08, 58, 54, accent, false, 151);
        draw3dAsciiKey(0.49, 0.08, 58, 54, accent, false, 211);
      }

      // Bite crimson flash on impact!
      if (isBiting && biteP >= 0.52 && biteP < 0.78) {
        const flashAlpha = (1 - (biteP - 0.52) / 0.26) * 0.48;
        ctx!.fillStyle = `rgba(220, 18, 18, ${flashAlpha.toFixed(3)})`;
        ctx!.fillRect(0, 0, width, height);
      }

      // Stage A RGB Chromatic Glitch Tears during ENTER talk -> then trigger JAWS BITE LUNGE -> then CRUMBLE!
      if (activeMode === 'exiting' && exitPhase === 'zoom-talk') {
        if (zoomProg > 0.45) {
          const glitchCount = Math.floor(3 + zoomProg * 8);
          for (let g = 0; g < glitchCount; g++) {
            const gy = Math.random() * height;
            const gh = 4 + Math.random() * 14;
            const gx = Math.random() * width * 0.7;
            const gw = 60 + Math.random() * 240;
            ctx!.fillStyle = g % 2 === 0 ? 'rgba(255, 40, 40, 0.34)' : 'rgba(0, 230, 255, 0.26)';
            ctx!.fillRect(gx, gy, gw, gh);
          }
        }

        // Wait until Great White finishes talking, THEN lunge and BITE the camera!
        if ((zoomElapsed >= 1900 && !audio.speaking) || zoomElapsed >= 3800) {
          exitPhase = 'bite';
          exitPhaseStartMs = now;
          biteChompPlayed = false;
          audio.biteLunge();
        }
      } else if (isBiting && biteElapsed >= 680) {
        // Right after the Great White CHOMPS shut, the ENTIRE ASCII screen collapses & crumbles!
        triggerFullScreenCrumble(now, curZoom, camX, camY, cx, cy, halfW, halfH, baseFontSize, t);
      }

      // Crawling multi-legged bugs projected onto curved CRT glass
      if (controlsShown && !isExitingZoom) {
        for (let i = 0; i < bugs.length; i++) {
          const b = bugs[i]!;
          b.legPhase += 0.34;
          b.angle += (Math.random() - 0.5) * 0.14;
          b.u += Math.cos(b.angle) * 0.0045;
          b.v += Math.sin(b.angle) * 0.0045;

          if (b.u < -0.92) { b.u = -0.92; b.angle = Math.PI - b.angle; }
          if (b.u > 0.92) { b.u = 0.92; b.angle = Math.PI - b.angle; }
          if (b.v < -0.82) { b.v = -0.82; b.angle = -b.angle; }
          if (b.v > 0.82) { b.v = 0.82; b.angle = -b.angle; }

          const bp = projectOnCurvedCrt(b.u, b.v, 0.16, camX, camY, curZoom, cx, cy, halfW, halfH);
          b.sx = bp.sx;
          b.sy = bp.sy;
          drawCrawlingBug(ctx!, b, accent, bp.persp * 0.88);
        }
      }

      ctx!.font = '600 14px "JetBrains Mono", monospace';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i]!;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.92;
        sp.vy *= 0.92;
        sp.life -= 0.036;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx!.globalAlpha = sp.life;
        ctx!.fillStyle = sp.life > 0.6 ? '#ffffff' : accent;
        ctx!.shadowColor = accent;
        ctx!.shadowBlur = 8;
        ctx!.fillText(sp.char, sp.x, sp.y);
      }

      ctx!.shadowBlur = 0;
      ctx!.globalAlpha = 1;
      rafId = requestAnimationFrame(drawFrame);
    }

    stopLoop();
    rafId = requestAnimationFrame(drawFrame);
  }

  function enterBiosMode(): void {
    clearIdleTimer();
    audio.stopSpeech();
    activeMode = 'bios';
    biosStartMs = performance.now();
    biosLinesShown = 0;
    biosReadyShown = false;
    biosReadyEl!.hidden = true;
    controlGroups.forEach((el) => (el.hidden = true));
    if (rafId === null) startUnifiedLoop();
  }

  function triggerBiosStart(): void {
    if (activeMode !== 'bios') return;
    activeMode = 'bios-booting';
    biosBootStartMs = performance.now();
    biosReadyEl!.hidden = true;
    audio.blip(680, 0.07, 'square', 0.055);
    window.setTimeout(() => audio.staticBurst(0.28, 0.08), 540);
  }

  function enterSceneMode(isReturn: boolean): void {
    clearIdleTimer();
    activeMode = 'scene';
    sceneStartMs = performance.now();
    sceneIsReturn = isReturn;
    streamRowProgress = 0;
    lastBeepRow = -1;
    riseScale = 0;
    riseFinished = false;
    controlsShown = false;
    exitPhase = 'zoom-talk';
    exitPowerDownPlayed = false;
    crumbleGlyphs.length = 0;
    biosReadyEl!.hidden = true;
    controlGroups.forEach((el) => (el.hidden = true));
    audio.startAmbientHum();
    if (rafId === null) startUnifiedLoop();
  }

  function openGate(mode: 'bios' | 'scene', isReturn = false): void {
    gate!.hidden = false;
    document.body.classList.add('crt-locked');
    if (mode === 'bios') {
      enterBiosMode();
    } else {
      enterSceneMode(isReturn);
    }
  }

  function finishCloseGate(): void {
    clearIdleTimer();
    audio.stopSpeech();
    audio.stopAmbientHum();
    stopLoop();
    activeMode = 'closed';
    biosReadyEl!.hidden = true;
    controlGroups.forEach((el) => (el.hidden = true));
    gate!.hidden = true;
    document.body.classList.remove('crt-locked');
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      /* ignore */
    }
  }

  // Click ENTER: Zoom into Hammerhead & TALK -> Right after talking finishes, FULL-SCREEN TEXT CRUMBLES -> Crash Console -> CRT Dot!
  function startEnterCinematic(): void {
    if (activeMode !== 'scene') {
      finishCloseGate();
      return;
    }
    if (reducedMotion) {
      finishCloseGate();
      return;
    }

    clearIdleTimer();
    activeMode = 'exiting';
    exitPhase = 'zoom-talk';
    exitStartMs = performance.now();
    exitPhaseStartMs = exitStartMs;
    biteChompPlayed = false;
    exitPowerDownPlayed = false;
    crumbleGlyphs.length = 0;
    controlGroups.forEach((el) => (el.hidden = true));
    audio.blip(740, 0.08, 'square', 0.055);
    audio.enterZoomDrone();
    audio.speak(pickLine(VOICE_LINES.enter), true, false, 0);
  }

  function triggerShatterToGatekeeper(): void {
    if (!shatter || !shatterCanvas || !shatterErrors || reducedMotion) {
      openGate('scene', true);
      return;
    }

    audio.glassBreak();
    runLivePageShatter(shatter, shatterCanvas, shatterErrors, getAccentColor(), () => {
      openGate('scene', true);
    });
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!controlsShown || activeMode !== 'scene') return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (let i = 0; i < bugs.length; i++) {
      const b = bugs[i]!;
      if (Math.hypot(b.sx - x, b.sy - y) < 38) {
        squashed++;
        if (bugsCountEl) bugsCountEl.textContent = String(squashed);
        audio.squash();

        const milestoneLine = VOICE_LINES.bugMilestones[squashed];
        if (milestoneLine) {
          audio.speak(milestoneLine, false, false, 3500);
        }
        scheduleIdleTalk();

        const chars = ['*', '+', '#', 'x', '·', '%'];
        for (let k = 0; k < 14; k++) {
          const ang = (Math.PI * 2 * k) / 14 + Math.random() * 0.25;
          const spd = 1.8 + Math.random() * 4.2;
          sparks.push({
            x: b.sx,
            y: b.sy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 1,
            char: chars[k % chars.length]!
          });
        }

        b.u = Math.random() < 0.5 ? -0.88 : 0.88;
        b.v = (Math.random() - 0.5) * 1.3;
        return;
      }
    }

    // Spawn a breaking jagged void gap right where you clicked (immediately heals back over ~650ms!)
    voidRifts.push({
      x,
      y,
      born: performance.now(),
      maxR: 54 + Math.random() * 18,
      seed: Math.random() * Math.PI * 2
    });
    if (voidRifts.length > 6) voidRifts.shift();

    const un = (x / rect.width) * 2 - 1;
    const vn = (y / rect.height) * 2 - 1;
    if (Math.abs(un) < 0.28 && Math.abs(vn) < 0.45) {
      provokedUntil = performance.now() + 950;
      audio.speak(pickLine(VOICE_LINES.provoked), true, false, 2400);
      scheduleIdleTalk();
      return;
    }

    audio.staticBurst(0.08, 0.065);
    audio.blip(145, 0.06, 'sawtooth', 0.035);
  });

  gate.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerY = (e.clientY / window.innerHeight - 0.5) * 2;

    const now = performance.now();
    const last = cursorTrail[cursorTrail.length - 1];
    if (!last || Math.hypot(e.clientX - last.x, e.clientY - last.y) > 8) {
      cursorTrail.push({ x: e.clientX, y: e.clientY, born: now });
      if (cursorTrail.length > 20) cursorTrail.shift();
    }
  });

  gate.addEventListener('pointerleave', () => {
    cursorTrail.length = 0;
  });

  hoverEnterBtn?.addEventListener('pointerenter', () => {
    hoverEnter = true;
    audio.hoverTick();
  });
  hoverEnterBtn?.addEventListener('pointerleave', () => {
    hoverEnter = false;
  });
  hoverSfxEls.forEach((el) => {
    el.addEventListener('pointerenter', () => audio.hoverTick());
  });

  biosStartBtn?.addEventListener('click', triggerBiosStart);
  biosSkipBtn?.addEventListener('click', finishCloseGate);
  replayBiosBtn?.addEventListener('click', enterBiosMode);

  soundBtn?.addEventListener('click', () => {
    const nextMuted = !audio.muted;
    soundBtn.setAttribute('aria-pressed', String(nextMuted));
    soundBtn.classList.toggle('is-alarmed', nextMuted);

    if (nextMuted) {
      provokedUntil = performance.now() + 650;
      audio.speak(VOICE_LINES.mute[0]!, true, true, 0);
      audio.stopAmbientHum();
      audio.muted = true;
    } else {
      audio.muted = false;
      audio.startAmbientHum();
      audio.hoverTick();
    }
  });

  enterBtns.forEach((btn) => btn.addEventListener('click', startEnterCinematic));
  summonHandler = triggerShatterToGatekeeper;
  summonBtns.forEach((btn) => btn.addEventListener('click', triggerShatterToGatekeeper));

  document.addEventListener('keydown', (e) => {
    if (activeMode === 'closed') return;
    if (e.key === 'Escape') {
      finishCloseGate();
    } else if (e.key === 'Enter' && activeMode === 'bios' && biosReadyShown) {
      triggerBiosStart();
    }
  });

  if (isHomePage && !reducedMotion) {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      seen = false;
    }
    if (!seen) {
      openGate('bios', false);
    }
  }
}
