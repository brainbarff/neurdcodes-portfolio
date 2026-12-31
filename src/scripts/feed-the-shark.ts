import { readSupabaseConfig, supabaseGet, supabaseRpc } from './lib/supabase-rest';
import { getActiveSeason, type ActiveSeason } from './lib/seasons';

interface GrowthStage {
  readonly level: number;
  readonly name: string;
  readonly minMeals: number;
  readonly drawW: number;
  readonly frontW: number;
  readonly speed: number;
  readonly spriteUrl: string;
  readonly frontUrl: string;
  readonly scary: boolean;
}

interface FoodDrop {
  x: number;
  y: number;
  vy: number;
  kind: number;
  bobPhase: number;
  targetY: number;
}

interface TankParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface BloodPlume {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
}

interface EmotePop {
  x: number;
  y: number;
  kind: 'heart' | 'text';
  text?: string;
  color: string;
  life: number;
}

interface GlassCrack {
  x: number;
  y: number;
  life: number;
}

const PREY_CYCLE = [
  {
    name: 'Reef Fish',
    burst: ['#38bdf8', '#fb923c', '#ffffff'],
    palette: { o: '#0f172a', a: '#fb923c', b: '#fed7aa', w: '#ffffff', e: '#09090b' } as Record<string, string>,
    sprite: [
      '..ooo..',
      'o.awao.',
      'ooawaeo',
      'o.abao.',
      '..ooo..',
    ],
  },
  {
    name: 'Shrimp',
    burst: ['#fb7185', '#fecdd3', '#ffffff'],
    palette: { o: '#1e1b2e', a: '#fb7185', b: '#fda4af', w: '#ffe4e6', e: '#09090b' } as Record<string, string>,
    sprite: [
      '..oooo.',
      '.oabaeo',
      'oabwbo.',
      'oa.oo..',
      '.o.....',
    ],
  },
  {
    name: 'Deep Squid',
    burst: ['#c084fc', '#e9d5ff', '#ffffff'],
    palette: { o: '#1e1b4b', a: '#a855f7', b: '#d8b4fe', e: '#09090b', k: '#ffffff' } as Record<string, string>,
    sprite: [
      '..oo..',
      '.obbo.',
      'oabbao',
      '.oekeo',
      '.oaaao',
      'o.o.o.',
    ],
  },
  {
    name: 'Angler Snack',
    burst: ['#facc15', '#fef08a', '#38bdf8'],
    palette: { o: '#0f172a', a: '#475569', b: '#94a3b8', g: '#fde047', e: '#ffffff' } as Record<string, string>,
    sprite: [
      '....oog',
      '..ooo..',
      'o.abbeo',
      'ooaaaao',
      'o.oooo.',
    ],
  },
] as const;

const HEART_SPRITE = [
  '.oo.oo.',
  'orrprro',
  'orrrrro',
  '.orrro.',
  '..oro..',
  '...o...',
] as const;

const HEART_PALETTE: Record<string, string> = {
  o: '#4c0519',
  r: '#fb7185',
  p: '#fecdd3',
};

// Tiny pixel Hermit Crab (walks along seabed & hides inside shell when shark swoops low!)
const CRAB_WALK_SPRITE = [
  '..sss..',
  '.ssbss.',
  '.sbsbso',
  'rrsssor',
  'r.r.r.r',
] as const;

const CRAB_HIDE_SPRITE = [
  '.......',
  '..sss..',
  '.ssbss.',
  '.sbsbs.',
  '.sssss.',
] as const;

const CRAB_PALETTE: Record<string, string> = {
  s: '#9a3412',
  b: '#fb923c',
  r: '#f87171',
  o: '#09090b',
};

// Sleek tiny pixel Remora cleaner fish (tags along under LVL 3-5 sharks!)
const REMORA_SPRITE = [
  'o..ddd..',
  'oolllle.',
  'o..www..',
] as const;

const REMORA_PALETTE: Record<string, string> = {
  o: '#1e293b',
  d: '#475569',
  l: '#94a3b8',
  w: '#e2e8f0',
  e: '#09090b',
};

const SANTA_HAT_SPRITE = [
  '.....ww',
  '...rrrw',
  '..rrrr.',
  '.rrrrr.',
  'wwwwwww',
] as const;

const SANTA_HAT_PALETTE: Record<string, string> = {
  r: '#dc2626',
  w: '#f8fafc',
};

const PARTY_HAT_SPRITE = [
  '...p...',
  '...y...',
  '..yby..',
  '.yyyyy.',
  'bbyyybb',
] as const;

const PARTY_HAT_PALETTE: Record<string, string> = {
  p: '#f472b6',
  y: '#facc15',
  b: '#38bdf8',
};

const BLOOD_PALETTE = ['#ef4444', '#dc2626', '#b91c1c', '#991b1b', '#f87171'] as const;

const CUTE_BEG_LINES = ['feed me?', 'snack pls?', 'hungry...', 'got fish?'] as const;
const SCARY_STARE_LINES = ['feed me.', 'hungry.', 'still waiting.', 'tap the glass.'] as const;

const GROWTH_STAGES: readonly GrowthStage[] = [
  {
    level: 1,
    name: 'BABY PUP',
    minMeals: 0,
    drawW: 66,
    frontW: 46,
    speed: 52,
    spriteUrl: '/sprites/shark-1.png',
    frontUrl: '/sprites/shark-front-cute.png',
    scary: false,
  },
  {
    level: 2,
    name: 'YOUNG SHARK',
    minMeals: 5,
    drawW: 88,
    frontW: 58,
    speed: 62,
    spriteUrl: '/sprites/shark-2.png',
    frontUrl: '/sprites/shark-front-cute.png',
    scary: false,
  },
  {
    level: 3,
    name: 'JUVENILE',
    minMeals: 20,
    drawW: 114,
    frontW: 74,
    speed: 72,
    spriteUrl: '/sprites/shark-3.png',
    frontUrl: '/sprites/shark-front-scary.png',
    scary: false,
  },
  {
    level: 4,
    name: 'SCARRED GREAT WHITE',
    minMeals: 50,
    drawW: 142,
    frontW: 92,
    speed: 82,
    spriteUrl: '/sprites/shark-4.png',
    frontUrl: '/sprites/shark-front-scary.png',
    scary: true,
  },
  {
    level: 5,
    name: 'APEX LEVIATHAN',
    minMeals: 120,
    drawW: 170,
    frontW: 112,
    speed: 90,
    spriteUrl: '/sprites/shark-5.png',
    frontUrl: '/sprites/shark-front-scary.png',
    scary: true,
  },
] as const;

const LOCAL_TOTAL_KEY = 'neurdcodes-shark-feeds-total';
const LOCAL_USER_KEY = 'neurdcodes-shark-feeds-yours';
const LOCAL_NAME_KEY = 'neurdcodes-shark-name';

function formatNum(n: number): string {
  return new Intl.NumberFormat('en-US').format(Math.max(0, Math.floor(n)));
}

function getStageForMeals(meals: number): GrowthStage {
  let chosen = GROWTH_STAGES[0]!;
  for (const s of GROWTH_STAGES) {
    if (meals >= s.minMeals) chosen = s;
  }
  return chosen;
}

function getNextStage(level: number): GrowthStage | null {
  return GROWTH_STAGES.find((s) => s.level === level + 1) ?? null;
}

function isManilaDaytime(): boolean {
  try {
    const hourStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Manila',
      hour: 'numeric',
      hour12: false,
    }).format(new Date());
    const hr = Number.parseInt(hourStr, 10);
    return hr >= 6 && hr < 18;
  } catch {
    return true;
  }
}

function initFeedTheShark(): void {
  const root = document.querySelector<HTMLElement>('[data-shark-feeder]');
  if (!root) return;

  const canvas = root.querySelector<HTMLCanvasElement>('[data-aquarium-canvas]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const supabaseCfg = readSupabaseConfig(root);
  const hasRemote = Boolean(supabaseCfg);

  const totalEl = root.querySelector<HTMLElement>('[data-feeder-total]');
  const stageEl = root.querySelector<HTMLElement>('[data-feeder-stage]');
  const lightEl = root.querySelector<HTMLElement>('[data-feeder-light]');
  const modeEl = root.querySelector<HTMLElement>('[data-feeder-mode]');
  const subEl = root.querySelector<HTMLElement>('[data-feeder-sub]');
  const yoursEl = root.querySelector<HTMLElement>('[data-feeder-yours]');
  const nextEl = root.querySelector<HTMLElement>('[data-feeder-next]');
  const preyLabelEl = root.querySelector<HTMLElement>('[data-feeder-prey]');
  const btn = root.querySelector<HTMLButtonElement>('[data-feeder-btn]');
  const pauseBtn = root.querySelector<HTMLButtonElement>('[data-feeder-pause]');
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-feeder-reset]');
  const nameBtn = root.querySelector<HTMLButtonElement>('[data-feeder-name-btn]');
  const nameEl = root.querySelector<HTMLElement>('[data-feeder-name]');
  const nameInput = root.querySelector<HTMLInputElement>('[data-feeder-name-input]');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = prefersReducedMotion;
  let needsStaticFrame = true;

  const spriteImages = new Map<string, HTMLImageElement>();
  const urlsToLoad = new Set<string>();
  for (const stage of GROWTH_STAGES) {
    urlsToLoad.add(stage.spriteUrl);
    urlsToLoad.add(stage.frontUrl);
  }
  for (const url of urlsToLoad) {
    const img = new Image();
    img.decoding = 'async';
    img.addEventListener('load', () => {
      needsStaticFrame = true;
    });
    img.src = url;
    spriteImages.set(url, img);
  }

  let total = 0;
  let yours = 0;
  let sharkName = 'Finley';
  let preyIdx = 0;
  let pendingSync = 0;
  let syncTimer: number | null = null;
  let daytime = isManilaDaytime();
  let activeSeason: ActiveSeason = getActiveSeason();

  window.addEventListener('neurdcodes:season-change', (ev) => {
    const detail = (ev as CustomEvent<{ active: ActiveSeason }>).detail;
    if (detail?.active) {
      activeSeason = detail.active;
      needsStaticFrame = true;
      if (activeSeason === 'birthday' && subEl) {
        subEl.textContent = `Happy Birthday, Luiz! Toss ${sharkName} a birthday treat!`;
      } else if (activeSeason === 'halloween' && subEl) {
        subEl.textContent = `Spooky waters... ${sharkName} turned spectral for Halloween!`;
      } else if (activeSeason === 'christmas' && subEl) {
        subEl.textContent = `Festive reef! ${sharkName} is wearing a Santa hat for Christmas.`;
      } else if (activeSeason === 'cny' && subEl) {
        subEl.textContent = `Kung Hei Fat Choi! Lucky crimson lanterns glow above ${sharkName}'s tank.`;
      } else if (activeSeason === 'new-year' && subEl) {
        subEl.textContent = `Happy New Year! Golden champagne bubbles fill ${sharkName}'s tank.`;
      }
    }
  });

  try {
    total = Number.parseInt(localStorage.getItem(LOCAL_TOTAL_KEY) || '0', 10) || 0;
    yours = Number.parseInt(localStorage.getItem(LOCAL_USER_KEY) || '0', 10) || 0;
    const savedName = localStorage.getItem(LOCAL_NAME_KEY)?.trim();
    if (savedName) sharkName = savedName.slice(0, 18);
  } catch {
    /* ignore */
  }

  if (lightEl) {
    lightEl.textContent = daytime ? '☀ MNL' : '☾ MNL';
    lightEl.title = daytime ? 'Daytime reef lighting (Manila)' : 'Nighttime bioluminescent lighting (Manila)';
  }

  let currentStage = getStageForMeals(total);
  let tankW = 640;
  let tankH = 280;

  function getSwimBounds(): { left: number; right: number; top: number; bottom: number; halfW: number } {
    const drawW = Math.min(currentStage.drawW, Math.round(tankW * 0.42));
    const halfW = drawW * 0.5;
    const top = 66;
    const bottom = Math.max(top + 40, tankH - 74);
    const left = Math.max(42, halfW + 8);
    const right = Math.max(left + 60, tankW - Math.max(42, halfW + 8));
    return { left, right, top, bottom, halfW };
  }

  function resizeCanvas(): void {
    const rect = root!.getBoundingClientRect();
    tankW = Math.max(280, Math.round(rect.width));
    tankH = Math.max(250, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas!.width = Math.round(tankW * dpr);
    canvas!.height = Math.round(tankH * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.imageSmoothingEnabled = false;
    needsStaticFrame = true;
  }

  function updatePauseButton(): void {
    if (!pauseBtn) return;
    pauseBtn.textContent = paused ? '▶' : '⏸';
    const label = paused ? 'Play aquarium animation' : 'Pause aquarium animation';
    pauseBtn.setAttribute('aria-label', label);
    pauseBtn.title = label;
  }

  const pet = {
    x: 200,
    y: 136,
    vx: 46,
    vy: 0,
    facing: 1 as 1 | -1,
    turnTimer: 0,
    pitch: 0,
    tailPhase: 0,
    wanderX: 460,
    wanderY: 132,
    wanderTimer: 2.6,
    strikeTimer: 0,
    petWiggleTimer: 0,
    stareTimer: 0,
    stareDuration: 5.0,
    stareCooldown: 14,
    stareText: 'feed me?',
    shakeTimer: 0,
    wakeTimer: 0,
    idleSeconds: 0,
  };

  // Cursor curiosity state
  const cursor = {
    active: false,
    x: 0,
    y: 0,
  };

  // Tiny tank companions: Hermit Crab on sand + Remora cleaner fish under grown sharks
  const crab = {
    x: 190,
    dir: 1 as 1 | -1,
    pauseTimer: 1.5,
    hiding: false,
  };

  const remora = {
    x: 170,
    y: 162,
    facing: 1 as 1 | -1,
  };

  const foods: FoodDrop[] = [];
  const particles: TankParticle[] = [];
  const plumes: BloodPlume[] = [];
  const emotes: EmotePop[] = [];
  const cracks: GlassCrack[] = [];

  const bubbles = Array.from({ length: 16 }, () => ({
    x: Math.random() * 640,
    y: Math.random() * 280,
    spd: 9 + Math.random() * 14,
    size: Math.random() < 0.5 ? 2 : 3,
  }));

  const plankton = Array.from({ length: 18 }, () => ({
    x: Math.random() * 640,
    y: 44 + Math.random() * 210,
    phase: Math.random() * Math.PI * 2,
    color: Math.random() < 0.55 ? '#38bdf8' : '#a78bfa',
  }));

  const kelpStalks = [
    { xRatio: 0.06, segs: 7, phase: 0 },
    { xRatio: 0.11, segs: 5, phase: 1.5 },
    { xRatio: 0.36, segs: 4, phase: 2.2 },
    { xRatio: 0.72, segs: 6, phase: 0.7 },
    { xRatio: 0.88, segs: 7, phase: 2.6 },
    { xRatio: 0.93, segs: 5, phase: 1.1 },
  ];

  function renderHud(): void {
    currentStage = getStageForMeals(total);
    if (nameEl) nameEl.textContent = sharkName;
    if (totalEl) totalEl.textContent = formatNum(total);
    if (stageEl) stageEl.textContent = `LVL ${currentStage.level} · ${currentStage.name}`;
    if (yoursEl) {
      yoursEl.textContent = `you've fed ${sharkName} ${formatNum(yours)} ${yours === 1 ? 'time' : 'times'}`;
    }
    const next = getNextStage(currentStage.level);
    if (nextEl) {
      nextEl.textContent = next
        ? `· ${Math.max(1, next.minMeals - total)} to ${next.name.toLowerCase()}`
        : '· final apex form';
    }
    const nextPrey = PREY_CYCLE[preyIdx % PREY_CYCLE.length]!;
    if (preyLabelEl) preyLabelEl.textContent = `Toss ${nextPrey.name}`;
  }

  // Inline click-to-rename shark
  function openNameEditor(): void {
    if (!nameBtn || !nameInput) return;
    nameBtn.hidden = true;
    nameInput.hidden = false;
    nameInput.value = sharkName;
    nameInput.focus();
    nameInput.select();
  }

  function commitSharkName(): void {
    if (!nameBtn || !nameInput) return;
    const cleaned = nameInput.value.trim().slice(0, 18);
    if (cleaned) {
      sharkName = cleaned;
      try {
        localStorage.setItem(LOCAL_NAME_KEY, sharkName);
      } catch {
        /* ignore */
      }
      if (subEl) subEl.textContent = `Renamed your shark to ${sharkName}!`;
    }
    nameInput.hidden = true;
    nameBtn.hidden = false;
    renderHud();
  }

  nameBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    openNameEditor();
  });

  nameInput?.addEventListener('click', (e) => e.stopPropagation());
  nameInput?.addEventListener('blur', commitSharkName);
  nameInput?.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      commitSharkName();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (nameInput && nameBtn) {
        nameInput.hidden = true;
        nameBtn.hidden = false;
      }
    }
  });

  function spawnPixelBurst(x: number, y: number, colors: readonly string[], count = 12): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = 28 + Math.random() * 64;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 8,
        size: Math.random() < 0.5 ? 2 : 3,
        color: colors[i % colors.length]!,
        life: 1,
        maxLife: 0.45 + Math.random() * 0.35,
      });
    }
  }

  function setFacingWithTurn(nextFacing: 1 | -1): void {
    if (nextFacing === pet.facing) return;
    pet.facing = nextFacing;
    pet.turnTimer = 0.12;
    spawnPixelBurst(pet.x, pet.y + 4, ['rgba(186,230,253,0.45)', 'rgba(148,163,184,0.35)'], 4);
  }

  function dropSnack(dropX?: number, dropY?: number): void {
    const kind = preyIdx % PREY_CYCLE.length;
    preyIdx = (preyIdx + 1) % PREY_CYCLE.length;

    const b = getSwimBounds();
    const minX = Math.max(40, b.left - 12);
    const maxX = Math.min(tankW - 40, b.right + 12);
    const x = dropX !== undefined ? Math.max(minX, Math.min(maxX, dropX)) : minX + Math.random() * Math.max(20, maxX - minX);
    const startY = dropY !== undefined ? Math.max(b.top - 10, Math.min(b.bottom, dropY)) : b.top - 10;
    const targetY =
      dropY !== undefined
        ? Math.max(b.top + 4, Math.min(b.bottom - 4, dropY))
        : b.top + 10 + Math.random() * Math.max(16, b.bottom - b.top - 20);

    foods.push({
      x,
      y: startY,
      vy: 46,
      kind,
      bobPhase: Math.random() * Math.PI * 2,
      targetY,
    });

    if (pet.stareTimer > 0) {
      pet.stareTimer = 0;
      emotes.push({
        x: pet.x,
        y: pet.y - 34,
        kind: 'text',
        text: '!',
        color: currentStage.scary ? '#ef4444' : '#facc15',
        life: 0.95,
      });
    }
    pet.idleSeconds = 0;
    pet.stareCooldown = 18 + Math.random() * 8;

    spawnPixelBurst(x, startY, ['#bae6fd', '#38bdf8', '#e2e8f0'], 6);
    if (subEl) {
      subEl.textContent = currentStage.scary
        ? `Tossed ${PREY_CYCLE[kind]!.name} — ${sharkName} locked on immediately.`
        : `Dropped ${PREY_CYCLE[kind]!.name} for ${sharkName}!`;
    }
    renderHud();
  }

  function handlePetOrPokeShark(): void {
    pet.idleSeconds = 0;
    if (currentStage.level <= 2) {
      pet.stareDuration = 3.8;
      pet.stareTimer = 3.8;
      pet.stareText = 'hehe ♥';
      pet.petWiggleTimer = 0.65;
      pet.stareCooldown = 18 + Math.random() * 6;
      emotes.push({ x: pet.x - 10, y: pet.y - 24, kind: 'heart', color: '#fb7185', life: 1.2 });
      emotes.push({ x: pet.x + 12, y: pet.y - 30, kind: 'heart', color: '#fb7185', life: 1.05 });
      spawnPixelBurst(pet.x, pet.y - 8, ['#fb7185', '#fecdd3', '#bae6fd'], 10);
      if (subEl) subEl.textContent = `${sharkName} loved the head pats!`;
    } else {
      pet.stareDuration = 3.2;
      pet.stareTimer = 3.2;
      pet.stareText = currentStage.level === 5 ? 'WATCH YOUR FINGERS.' : "don't tap the glass.";
      pet.strikeTimer = 0.45;
      pet.shakeTimer = 0.25;
      pet.stareCooldown = 16 + Math.random() * 6;
      cracks.push({ x: pet.x, y: pet.y, life: 1 });
      spawnPixelBurst(pet.x, pet.y, ['#e2e8f0', '#94a3b8', '#ef4444'], 12);
      if (subEl) {
        subEl.textContent =
          currentStage.level === 5
            ? `${sharkName} slammed against the glass!`
            : `${sharkName} snapped at your cursor!`;
      }
    }
  }

  function onMealEaten(x: number, y: number, foodKind: number): void {
    const prevLevel = currentStage.level;
    total++;
    yours++;

    try {
      localStorage.setItem(LOCAL_TOTAL_KEY, String(total));
      localStorage.setItem(LOCAL_USER_KEY, String(yours));
    } catch {
      /* ignore */
    }

    const nextStage = getStageForMeals(total);
    const evolved = nextStage.level > prevLevel;

    pet.strikeTimer = 0.42;
    pet.idleSeconds = 0;
    pet.stareCooldown = 18 + Math.random() * 8;

    const snack = PREY_CYCLE[foodKind % PREY_CYCLE.length]!;

    if (nextStage.scary) {
      plumes.push({ x, y, r: 8, maxR: nextStage.level === 5 ? 42 : 32, life: 1 });
      spawnPixelBurst(x, y, BLOOD_PALETTE, evolved ? 22 : 16);
      emotes.push({
        x,
        y: y - 24,
        kind: 'text',
        text: evolved ? `EVOLVED · LVL ${nextStage.level}` : 'CHOMP!',
        color: '#ef4444',
        life: 1.2,
      });
    } else if (nextStage.level === 3) {
      spawnPixelBurst(x, y, [...snack.burst, '#ef4444'], evolved ? 18 : 12);
      emotes.push({
        x,
        y: y - 22,
        kind: 'text',
        text: evolved ? 'LVL 3 · JUVENILE' : 'SNAP!',
        color: evolved ? '#facc15' : '#f87171',
        life: 1.15,
      });
    } else {
      spawnPixelBurst(x, y, [...snack.burst, '#fb7185'], evolved ? 18 : 10);
      if (evolved) {
        emotes.push({
          x,
          y: y - 22,
          kind: 'text',
          text: `LVL ${nextStage.level}!`,
          color: '#facc15',
          life: 1.25,
        });
      } else {
        emotes.push({
          x,
          y: y - 20,
          kind: 'heart',
          color: '#fb7185',
          life: 1.15,
        });
      }
    }

    if (subEl) {
      if (evolved) {
        subEl.textContent = nextStage.scary
          ? `${sharkName} grew into ${nextStage.name}... the glass feels smaller now.`
          : `${sharkName} grew into ${nextStage.name}!`;
      } else if (nextStage.level === 5) {
        subEl.textContent = `${sharkName} devoured the ${snack.name}. Still hungry.`;
      } else if (nextStage.level === 4) {
        subEl.textContent = `${sharkName} tore through the ${snack.name}.`;
      } else {
        subEl.textContent = `Nom! ${sharkName} enjoyed the ${snack.name}.`;
      }
    }

    renderHud();

    if (hasRemote) {
      pendingSync++;
      if (syncTimer !== null) window.clearTimeout(syncTimer);
      syncTimer = window.setTimeout(() => {
        void flushRemoteIncrements();
      }, 350);
    }
  }

  async function fetchRemoteTotal(): Promise<void> {
    if (!supabaseCfg) return;
    try {
      const rows = await supabaseGet<{ count?: number }[]>(
        supabaseCfg,
        'site_counters?key=eq.shark_feeds&select=count'
      );
      const remoteCount = rows[0]?.count;
      if (typeof remoteCount === 'number' && Number.isFinite(remoteCount)) {
        total = remoteCount;
        try {
          localStorage.setItem(LOCAL_TOTAL_KEY, String(total));
        } catch {
          /* ignore */
        }
        if (modeEl) modeEl.textContent = 'GLOBAL';
        renderHud();
      }
    } catch {
      if (modeEl) modeEl.textContent = 'LOCAL';
    }
  }

  async function flushRemoteIncrements(): Promise<void> {
    if (!supabaseCfg || pendingSync <= 0) return;
    const delta = pendingSync;
    pendingSync = 0;

    try {
      const newCount = await supabaseRpc<number>(supabaseCfg, 'increment_shark_feeds', { delta });
      if (typeof newCount === 'number' && Number.isFinite(newCount)) {
        total = newCount;
        try {
          localStorage.setItem(LOCAL_TOTAL_KEY, String(total));
        } catch {
          /* ignore */
        }
        renderHud();
      }
    } catch {
      /* keep optimistic local count */
    }
  }

  function drawSpriteGrid(
    c: CanvasRenderingContext2D,
    sprite: readonly string[],
    palette: Record<string, string>,
    cx: number,
    cy: number,
    ps: number,
    flipX = false
  ): void {
    const rows = sprite.length;
    const cols = sprite[0]!.length;
    const ox = -Math.floor((cols * ps) / 2);
    const oy = -Math.floor((rows * ps) / 2);

    c.save();
    c.translate(Math.round(cx), Math.round(cy));
    if (flipX) c.scale(-1, 1);
    for (let r = 0; r < rows; r++) {
      const rowStr = sprite[r]!;
      for (let col = 0; col < cols; col++) {
        const ch = rowStr[col]!;
        if (ch === '.') continue;
        const color = palette[ch];
        if (!color) continue;
        c.fillStyle = color;
        c.fillRect(ox + col * ps, oy + r * ps, ps, ps);
      }
    }
    c.restore();
  }

  function drawPixelFood(c: CanvasRenderingContext2D, f: FoodDrop): void {
    const spec = PREY_CYCLE[f.kind % PREY_CYCLE.length]!;
    const py = f.y + Math.sin(f.bobPhase) * 2;
    drawSpriteGrid(c, spec.sprite, spec.palette, f.x, py, 2.5);
  }

  function drawSpeechBubble(c: CanvasRenderingContext2D, x: number, y: number, text: string, scary: boolean): void {
    c.save();
    c.font = '600 10.5px "JetBrains Mono", monospace';
    const textW = Math.ceil(c.measureText(text).width);
    const padX = 8;
    const bw = textW + padX * 2;
    const bh = 22;

    const bx = Math.max(10, Math.min(tankW - bw - 10, Math.round(x - bw / 2)));
    const by = Math.max(42, Math.round(y - bh - 10));

    c.fillStyle = scary ? 'rgba(24, 12, 16, 0.92)' : 'rgba(15, 23, 42, 0.92)';
    c.strokeStyle = scary ? 'rgba(239, 68, 68, 0.75)' : 'rgba(148, 163, 184, 0.65)';
    c.lineWidth = 1.25;

    c.fillRect(bx, by, bw, bh);
    c.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

    const tipX = Math.max(bx + 8, Math.min(bx + bw - 8, Math.round(x)));
    c.beginPath();
    c.moveTo(tipX - 4, by + bh);
    c.lineTo(tipX, by + bh + 5);
    c.lineTo(tipX + 4, by + bh);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = scary ? '#fca5a5' : '#f1f5f9';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
    c.restore();
  }

  function drawGlassCrack(c: CanvasRenderingContext2D, cr: GlassCrack): void {
    c.save();
    c.globalAlpha = Math.max(0, cr.life * 0.75);
    c.strokeStyle = '#e2e8f0';
    c.lineWidth = 1.2;
    const rays = [
      [-26, -14],
      [-12, -28],
      [18, -22],
      [28, 6],
      [10, 26],
      [-20, 18],
    ];
    for (const [rx, ry] of rays) {
      c.beginPath();
      c.moveTo(cr.x, cr.y);
      c.lineTo(cr.x + rx * 0.55, cr.y + ry * 0.45 + 3);
      c.lineTo(cr.x + rx, cr.y + ry);
      c.stroke();
    }
    c.restore();
  }

  function drawRealisticShark(c: CanvasRenderingContext2D): void {
    const isStaring = pet.stareTimer > 0 && foods.length === 0;
    const isTurning = pet.turnTimer > 0;
    const frontImg = spriteImages.get(currentStage.frontUrl);
    const sideImg = spriteImages.get(currentStage.spriteUrl);

    if ((isStaring || isTurning) && frontImg && frontImg.complete && frontImg.naturalWidth > 0) {
      const baseFrontW = Math.min(currentStage.frontW, Math.round(tankW * 0.34));
      let zoom = 0.94;
      let bubbleAlpha = 0;
      if (isStaring) {
        const elapsed = Math.max(0, pet.stareDuration - pet.stareTimer);
        const remaining = pet.stareTimer;
        const easeIn = Math.min(1, elapsed / 0.85);
        const easeOut = Math.min(1, remaining / 0.85);
        const smoothIn = easeIn * easeIn * (3 - 2 * easeIn);
        const smoothOut = easeOut * easeOut * (3 - 2 * easeOut);
        const env = Math.min(smoothIn, smoothOut);
        zoom = 0.95 + env * (currentStage.scary ? 0.16 : 0.12);
        bubbleAlpha = env;
      }

      const drawW = Math.round(baseFrontW * zoom);
      const drawH = Math.round((frontImg.naturalHeight / frontImg.naturalWidth) * drawW);
      const bob = Math.sin(pet.tailPhase * 0.42) * 2.2;
      const wiggle =
        pet.petWiggleTimer > 0
          ? Math.sin(pet.petWiggleTimer * 26) * 0.14
          : isStaring
            ? Math.sin(pet.tailPhase * 0.28) * (currentStage.scary ? 0.02 : 0.05)
            : 0;

      c.save();
      c.imageSmoothingEnabled = false;
      c.translate(Math.round(pet.x), Math.round(pet.y + bob));
      c.rotate(wiggle);

      if (activeSeason === 'halloween') {
        c.filter = 'grayscale(1) contrast(1.55) brightness(1.38)';
        c.shadowColor = 'rgba(244, 244, 245, 0.55)';
        c.shadowBlur = 14;
      } else if (currentStage.level === 5) {
        c.shadowColor = 'rgba(220, 38, 38, 0.48)';
        c.shadowBlur = 16;
      }

      c.drawImage(frontImg, Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);
      c.filter = 'none';
      c.shadowBlur = 0;

      if (activeSeason === 'christmas') {
        drawSpriteGrid(c, SANTA_HAT_SPRITE, SANTA_HAT_PALETTE, 0, Math.round(-drawH * 0.48), 2);
      } else if (activeSeason === 'birthday' || activeSeason === 'new-year') {
        drawSpriteGrid(c, PARTY_HAT_SPRITE, PARTY_HAT_PALETTE, 0, Math.round(-drawH * 0.5), 2);
      }
      c.restore();

      if (isStaring && pet.stareText && bubbleAlpha > 0.08) {
        c.save();
        c.globalAlpha = bubbleAlpha;
        drawSpeechBubble(c, pet.x, pet.y - drawH * 0.5 + bob, pet.stareText, currentStage.scary);
        c.restore();
      }
      return;
    }

    if (!sideImg || !sideImg.complete || sideImg.naturalWidth === 0) return;

    const drawW = Math.min(currentStage.drawW, Math.round(tankW * 0.42));
    const drawH = Math.round((sideImg.naturalHeight / sideImg.naturalWidth) * drawW);

    const glideY = Math.sin(pet.tailPhase * 0.5) * 1.6;
    const lungeX = pet.strikeTimer > 0 ? Math.sin((pet.strikeTimer / 0.42) * Math.PI) * 7 * pet.facing : 0;
    const bitePitch =
      pet.strikeTimer > 0
        ? Math.sin((pet.strikeTimer / 0.42) * Math.PI) * (currentStage.scary ? -0.11 : -0.07)
        : 0;

    const tailSweep = Math.sin(pet.tailPhase);
    const tailLenScale = 1 - Math.abs(tailSweep) * 0.14;
    const tailSkewY = tailSweep * 0.045;

    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(Math.round(pet.x + lungeX), Math.round(pet.y + glideY));
    c.scale(pet.facing, 1);
    c.rotate(pet.pitch + bitePitch);

    if (activeSeason === 'halloween') {
      c.filter = 'grayscale(1) contrast(1.55) brightness(1.35)';
      c.shadowColor = 'rgba(244, 244, 245, 0.52)';
      c.shadowBlur = 12;
    } else if (currentStage.level === 5) {
      c.shadowColor = 'rgba(185, 28, 28, 0.32)';
      c.shadowBlur = 10;
    }

    const splitRatio = 0.29;
    const srcTailW = Math.round(sideImg.naturalWidth * splitRatio);
    const srcBodyW = sideImg.naturalWidth - srcTailW;
    const dstTailW = Math.round(drawW * splitRatio);
    const dstBodyW = drawW - dstTailW;

    const jointX = -drawW * 0.5 + dstTailW;
    const oy = -drawH * 0.5;

    c.save();
    c.translate(jointX, 0);
    c.transform(tailLenScale, tailSkewY, 0, 1, 0, 0);
    c.drawImage(sideImg, 0, 0, srcTailW + 1, sideImg.naturalHeight, -dstTailW, oy, dstTailW + 1, drawH);
    c.restore();

    c.drawImage(sideImg, srcTailW, 0, srcBodyW, sideImg.naturalHeight, jointX, oy, dstBodyW, drawH);
    c.filter = 'none';
    c.shadowBlur = 0;

    // Seasonal accessories & skeletal ribs directly on the swimming pixel shark
    if (activeSeason === 'halloween') {
      c.fillStyle = 'rgba(244, 244, 245, 0.85)';
      const ribY = -2;
      for (let r = 0; r < 4; r++) {
        c.fillRect(Math.round(-drawW * 0.08 + r * 6), ribY - 4, 2, 8);
      }
      // Glowing hollow orange eye
      c.fillStyle = '#fb923c';
      c.fillRect(Math.round(drawW * 0.24), Math.round(-drawH * 0.08), 3, 3);
    } else if (activeSeason === 'christmas') {
      drawSpriteGrid(
        c,
        SANTA_HAT_SPRITE,
        SANTA_HAT_PALETTE,
        Math.round(drawW * 0.16),
        Math.round(-drawH * 0.36),
        currentStage.level >= 4 ? 3 : 2
      );
    } else if (activeSeason === 'birthday' || activeSeason === 'new-year') {
      drawSpriteGrid(
        c,
        PARTY_HAT_SPRITE,
        PARTY_HAT_PALETTE,
        Math.round(drawW * 0.16),
        Math.round(-drawH * 0.38),
        currentStage.level >= 4 ? 3 : 2
      );
    }
    c.restore();
  }

  function drawAquariumBackdrop(c: CanvasRenderingContext2D, timeSec: number): void {
    const isAbyss = currentStage.level >= 5;
    const isDarkAdult = currentStage.level === 4;
    const grad = c.createLinearGradient(0, 0, 0, tankH);

    if (isAbyss) {
      grad.addColorStop(0, '#07080d');
      grad.addColorStop(0.65, '#0a0b12');
      grad.addColorStop(1, '#120d14');
    } else if (!daytime) {
      // Manila nighttime deep indigo-slate tank
      grad.addColorStop(0, '#070912');
      grad.addColorStop(0.65, '#090d19');
      grad.addColorStop(1, '#0e1322');
    } else if (isDarkAdult) {
      grad.addColorStop(0, '#0a0f1a');
      grad.addColorStop(0.65, '#0d1422');
      grad.addColorStop(1, '#101827');
    } else {
      // Manila daytime sunlit reef tank
      grad.addColorStop(0, '#0c1624');
      grad.addColorStop(0.65, '#0e192a');
      grad.addColorStop(1, '#111d2f');
    }
    c.fillStyle = grad;
    c.fillRect(0, 0, tankW, tankH);

    // Manila daytime angled sunlit god-rays vs nighttime bioluminescent plankton
    if (daytime) {
      c.save();
      const rayAlpha = isAbyss ? 0.02 : 0.045;
      for (let i = 0; i < 4; i++) {
        const rx = tankW * (0.14 + i * 0.24) + Math.sin(timeSec * 0.55 + i) * 18;
        const rayGrad = c.createLinearGradient(rx, 0, rx + 50, tankH * 0.85);
        rayGrad.addColorStop(0, `rgba(186, 230, 253, ${rayAlpha})`);
        rayGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
        c.fillStyle = rayGrad;
        c.beginPath();
        c.moveTo(rx - 18, 0);
        c.lineTo(rx + 20, 0);
        c.lineTo(rx + 78, tankH * 0.88);
        c.lineTo(rx + 18, tankH * 0.88);
        c.closePath();
        c.fill();
      }
      c.restore();
    } else {
      // Nighttime drifting bioluminescent plankton
      for (const pl of plankton) {
        const pulse = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 1.9 + pl.phase));
        c.globalAlpha = pulse;
        c.fillStyle = pl.color;
        c.fillRect(Math.round(pl.x), Math.round(pl.y + Math.sin(timeSec + pl.phase) * 3), 2, 2);
      }
      c.globalAlpha = 1;
    }

    // Water surface shimmer
    c.fillStyle = isAbyss ? 'rgba(239, 68, 68, 0.04)' : daytime ? 'rgba(186, 230, 253, 0.09)' : 'rgba(148, 163, 184, 0.05)';
    for (let wx = 0; wx < tankW; wx += 28) {
      const shift = Math.round(Math.sin(timeSec * 1.6 + wx * 0.05) * 3);
      c.fillRect(wx + shift, 38, 14, 2);
    }

    // Layered pixel seabed sand & pebbles
    const floorY = tankH - 14;
    c.fillStyle = '#141a26';
    c.fillRect(0, floorY, tankW, 14);
    c.fillStyle = '#1c2434';
    for (let sx = 0; sx < tankW; sx += 18) {
      const h = (sx / 18) % 3 === 0 ? 4 : 2;
      c.fillRect(sx, floorY - h, 14, h);
    }

    // Cozy pixel coral tufts
    const coral1X = Math.round(tankW * 0.22);
    c.fillStyle = '#9d174d';
    c.fillRect(coral1X, floorY - 9, 3, 9);
    c.fillRect(coral1X - 3, floorY - 7, 3, 5);
    c.fillRect(coral1X + 3, floorY - 6, 3, 4);
    c.fillStyle = '#db2777';
    c.fillRect(coral1X, floorY - 11, 3, 2);
    c.fillRect(coral1X - 3, floorY - 9, 3, 2);

    const coral2X = Math.round(tankW * 0.62);
    c.fillStyle = '#0f766e';
    c.fillRect(coral2X, floorY - 8, 3, 8);
    c.fillRect(coral2X + 3, floorY - 6, 3, 6);
    c.fillStyle = '#2dd4bf';
    c.fillRect(coral2X, floorY - 10, 3, 2);

    // Swaying pixel kelp stalks
    for (const k of kelpStalks) {
      const baseX = Math.round(k.xRatio * tankW);
      for (let seg = 0; seg < k.segs; seg++) {
        const sway = Math.round(Math.sin(timeSec * 2 + k.phase + seg * 0.55) * (seg > 1 ? 2.2 : 0));
        c.fillStyle = seg % 2 === 0 ? '#164e42' : '#1f6e5c';
        c.fillRect(baseX + sway, floorY - (seg + 1) * 6, 4, 6);
      }
    }

    // Companion 1: Tiny Pixel Hermit Crab scuttling along the sand!
    drawSpriteGrid(
      c,
      crab.hiding ? CRAB_HIDE_SPRITE : CRAB_WALK_SPRITE,
      CRAB_PALETTE,
      crab.x,
      floorY - 6,
      2,
      crab.dir < 0
    );

    // Rising pixel air bubbles (champagne gold for New Year/CNY/Birthday, icy for Christmas, eerie for Halloween)
    c.fillStyle =
      activeSeason === 'new-year' || activeSeason === 'cny' || activeSeason === 'birthday'
        ? 'rgba(250, 204, 21, 0.28)'
        : activeSeason === 'halloween'
          ? 'rgba(251, 146, 60, 0.24)'
          : activeSeason === 'valentines'
            ? 'rgba(251, 113, 133, 0.26)'
            : 'rgba(186, 230, 253, 0.17)';
    for (const b of bubbles) {
      c.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size);
    }

    // Seasonal tank corner FX (Halloween cobwebs + hanging spider, Christmas frosted gift rim, CNY lantern glow)
    if (activeSeason === 'halloween') {
      c.save();
      c.strokeStyle = 'rgba(228, 228, 231, 0.25)';
      c.lineWidth = 1;
      // Top-left mini cobweb
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(44, 14);
      c.moveTo(0, 0); c.lineTo(30, 34);
      c.moveTo(0, 0); c.lineTo(12, 46);
      c.moveTo(22, 7); c.quadraticCurveTo(16, 18, 6, 23);
      c.moveTo(38, 12); c.quadraticCurveTo(28, 30, 10, 40);
      c.stroke();
      // Tiny swaying pixel spider hanging on the right
      const spX = tankW - 26;
      const spY = 58 + Math.round(Math.sin(timeSec * 2.1) * 5);
      c.beginPath();
      c.moveTo(spX, 0); c.lineTo(spX, spY);
      c.stroke();
      c.fillStyle = '#e4e4e7';
      c.fillRect(spX - 2, spY, 4, 4);
      c.fillStyle = '#fb923c';
      c.fillRect(spX - 1, spY + 1, 1, 1);
      c.fillRect(spX + 1, spY + 1, 1, 1);
      c.restore();
    } else if (activeSeason === 'christmas') {
      // Frosted snow cap along tank top + subtle red/gold gift-wrap dashes
      c.fillStyle = 'rgba(248, 250, 252, 0.14)';
      c.fillRect(0, 36, tankW, 3);
      c.fillStyle = 'rgba(220, 38, 38, 0.32)';
      for (let gx = 0; gx < tankW; gx += 24) {
        c.fillRect(gx, 0, 10, 2);
      }
      c.fillStyle = 'rgba(250, 204, 21, 0.35)';
      for (let gx = 12; gx < tankW; gx += 24) {
        c.fillRect(gx, 0, 6, 2);
      }
    } else if (activeSeason === 'cny') {
      const g = c.createRadialGradient(tankW * 0.5, 0, 8, tankW * 0.5, 0, tankW * 0.55);
      g.addColorStop(0, 'rgba(220, 38, 38, 0.18)');
      g.addColorStop(0.5, 'rgba(245, 158, 11, 0.08)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = g;
      c.fillRect(0, 0, tankW, tankH * 0.55);
    } else if (activeSeason === 'ph-day') {
      c.fillStyle = 'rgba(37, 99, 235, 0.35)';
      c.fillRect(0, 0, Math.round(tankW * 0.34), 2);
      c.fillStyle = 'rgba(250, 204, 21, 0.45)';
      c.fillRect(Math.round(tankW * 0.34), 0, Math.round(tankW * 0.32), 2);
      c.fillStyle = 'rgba(220, 38, 38, 0.35)';
      c.fillRect(Math.round(tankW * 0.66), 0, Math.round(tankW * 0.34), 2);
    } else if (activeSeason === 'valentines') {
      const g = c.createRadialGradient(tankW * 0.5, tankH * 0.3, 10, tankW * 0.5, tankH * 0.3, tankW * 0.5);
      g.addColorStop(0, 'rgba(244, 63, 94, 0.1)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = g;
      c.fillRect(0, 0, tankW, tankH);
    }
  }

  let lastTs = performance.now();
  let visible = true;

  function step(ts: number): void {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const timeSec = ts / 1000;

    if (visible && (!paused || needsStaticFrame)) {
      const shouldSimulate = !paused;
      needsStaticFrame = false;

      if (shouldSimulate) {
      if (pet.strikeTimer > 0) pet.strikeTimer = Math.max(0, pet.strikeTimer - dt);
      if (pet.turnTimer > 0) pet.turnTimer = Math.max(0, pet.turnTimer - dt);
      if (pet.petWiggleTimer > 0) pet.petWiggleTimer = Math.max(0, pet.petWiggleTimer - dt);
      if (pet.shakeTimer > 0) pet.shakeTimer = Math.max(0, pet.shakeTimer - dt);

      for (const b of bubbles) {
        b.y -= b.spd * dt;
        if (b.y < 14) {
          b.y = tankH - 16;
          b.x = Math.random() * tankW;
        }
      }

      // Update tiny Hermit Crab on seabed
      const crabNearShark = Math.hypot(crab.x - pet.x, tankH - 20 - pet.y) < 76;
      crab.hiding = crabNearShark;
      if (!crab.hiding) {
        crab.pauseTimer -= dt;
        if (crab.pauseTimer <= 0) {
          crab.x += crab.dir * 14 * dt;
          if (crab.x < 34) {
            crab.dir = 1;
            crab.pauseTimer = 1.2 + Math.random() * 1.5;
          } else if (crab.x > tankW - 34) {
            crab.dir = -1;
            crab.pauseTimer = 1.2 + Math.random() * 1.5;
          } else if (Math.random() < dt * 0.22) {
            crab.pauseTimer = 1.0 + Math.random() * 1.8;
            if (Math.random() < 0.4) crab.dir = crab.dir === 1 ? -1 : 1;
          }
        }
      }

      const b = getSwimBounds();

      for (const f of foods) {
        f.bobPhase += dt * 4.2;
        if (f.y < f.targetY) {
          f.y = Math.min(f.targetY, f.y + f.vy * dt);
        }
        f.x = Math.max(b.left - 14, Math.min(b.right + 14, f.x));
        f.y = Math.max(b.top, Math.min(b.bottom, f.y));
      }

      const mouthX = pet.x + pet.facing * (b.halfW * 0.68);
      const mouthY = pet.y + 3;

      if (foods.length > 0) {
        pet.idleSeconds = 0;
        pet.stareTimer = 0;

        let ateIndex = -1;
        for (let i = 0; i < foods.length; i++) {
          const f = foods[i]!;
          const distMouth = Math.hypot(f.x - mouthX, f.y - mouthY);
          const distCenter = Math.hypot(f.x - pet.x, f.y - pet.y);
          if (distMouth < 26 || distCenter < Math.max(24, b.halfW * 0.52)) {
            ateIndex = i;
            break;
          }
        }

        if (ateIndex >= 0) {
          const eaten = foods.splice(ateIndex, 1)[0]!;
          onMealEaten(eaten.x, eaten.y, eaten.kind);
        } else {
          let nearestIdx = 0;
          let bestDist = Infinity;
          for (let i = 0; i < foods.length; i++) {
            const f = foods[i]!;
            const d = Math.hypot(f.x - mouthX, f.y - mouthY);
            if (d < bestDist) {
              bestDist = d;
              nearestIdx = i;
            }
          }
          const target = foods[nearestIdx]!;
          const dx = target.x - mouthX;
          const dy = target.y - mouthY;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const chaseSpd = currentStage.speed * 2.05;

          pet.vx += ((dx / dist) * chaseSpd - pet.vx) * Math.min(1, dt * 7);
          pet.vy += ((dy / dist) * chaseSpd - pet.vy) * Math.min(1, dt * 7);

          if (Math.abs(target.x - pet.x) > 12) {
            setFacingWithTurn(target.x >= pet.x ? 1 : -1);
          }
        }
      } else if (pet.stareTimer > 0) {
        pet.stareTimer = Math.max(0, pet.stareTimer - dt);
        pet.vx *= Math.pow(0.9, dt * 60);
        pet.vy *= Math.pow(0.9, dt * 60);
        pet.pitch += (0 - pet.pitch) * Math.min(1, dt * 5);
        if (pet.stareTimer === 0) {
          pet.vx = pet.facing * (currentStage.speed * 0.42);
        }
      } else if (cursor.active) {
        // Cursor Curiosity Tracking: Baby Pup swims over curiously; Apex stalks from a short distance!
        const desiredDist = currentStage.scary ? 74 : 52;
        const targetX = Math.max(b.left, Math.min(b.right, cursor.x));
        const targetY = Math.max(b.top, Math.min(b.bottom, cursor.y));
        const dx = targetX - pet.x;
        const dy = targetY - pet.y;
        const dist = Math.hypot(dx, dy);

        if (dist > desiredDist) {
          const trackSpd = currentStage.speed * (currentStage.scary ? 0.85 : 1.05);
          pet.vx += ((dx / dist) * trackSpd - pet.vx) * Math.min(1, dt * 3.5);
          pet.vy += ((dy / dist) * trackSpd - pet.vy) * Math.min(1, dt * 3.5);
        } else {
          pet.vx *= Math.pow(0.92, dt * 60);
          pet.vy *= Math.pow(0.92, dt * 60);
        }

        if (Math.abs(dx) > 16) {
          setFacingWithTurn(dx >= 0 ? 1 : -1);
        }
      } else {
        pet.idleSeconds += dt;
        pet.stareCooldown -= dt;

        const inMiddle = pet.x > b.left + 32 && pet.x < b.right - 32;
        if (pet.stareCooldown <= 0 && inMiddle) {
          const dur = currentStage.scary ? 4.8 : 5.6;
          pet.stareDuration = dur;
          pet.stareTimer = dur;
          pet.stareCooldown = 20 + Math.random() * 10;
          const lines = currentStage.scary ? SCARY_STARE_LINES : CUTE_BEG_LINES;
          pet.stareText = lines[Math.floor(Math.random() * lines.length)]!;
          if (subEl) {
            subEl.textContent = currentStage.scary
              ? `${sharkName} is staring right through the glass...`
              : `${sharkName} is looking right at you for snacks!`;
          }
        }

        pet.wanderTimer -= dt;
        const dx = pet.wanderX - pet.x;
        const dy = pet.wanderY - pet.y;
        const dist = Math.hypot(dx, dy);

        if (pet.wanderTimer <= 0 || dist < 24) {
          const goRight = pet.x < (b.left + b.right) * 0.5;
          const span = Math.max(40, b.right - b.left);
          pet.wanderX = goRight
            ? b.left + span * (0.62 + Math.random() * 0.36)
            : b.left + span * (0.02 + Math.random() * 0.36);
          pet.wanderY = b.top + 8 + Math.random() * Math.max(16, b.bottom - b.top - 16);
          pet.wanderTimer = 3.2 + Math.random() * 2.6;
        }

        const cruiseSpd = currentStage.speed * 0.9;
        if (dist > 2) {
          pet.vx += ((dx / dist) * cruiseSpd - pet.vx) * Math.min(1, dt * 2.6);
          pet.vy += ((dy / dist) * cruiseSpd - pet.vy) * Math.min(1, dt * 2.6);
        }

        if (Math.abs(pet.vx) > 12) {
          setFacingWithTurn(pet.vx >= 0 ? 1 : -1);
        }
      }

      pet.x += pet.vx * dt;
      pet.y += pet.vy * dt;
      if (pet.x < b.left) {
        pet.x = b.left;
        pet.vx = Math.abs(pet.vx) * 0.5;
      } else if (pet.x > b.right) {
        pet.x = b.right;
        pet.vx = -Math.abs(pet.vx) * 0.5;
      }
      if (pet.y < b.top) {
        pet.y = b.top;
        pet.vy = Math.abs(pet.vy) * 0.4;
      } else if (pet.y > b.bottom) {
        pet.y = b.bottom;
        pet.vy = -Math.abs(pet.vy) * 0.4;
      }

      // Companion 2: Remora cleaner fish glides faithfully below Juvenile / Adult / Apex shark
      if (currentStage.level >= 3) {
        const targetRX = pet.x - pet.facing * (b.halfW * 0.25);
        const targetRY = Math.min(tankH - 28, pet.y + 24 + Math.sin(timeSec * 3.5) * 3);
        remora.x += (targetRX - remora.x) * Math.min(1, dt * 4.5);
        remora.y += (targetRY - remora.y) * Math.min(1, dt * 4.5);
        if (Math.abs(targetRX - remora.x) > 3) {
          remora.facing = targetRX >= remora.x ? 1 : -1;
        }
      }

      if (pet.stareTimer <= 0) {
        const horizSpd = Math.max(25, Math.abs(pet.vx));
        const targetPitch = Math.max(-0.24, Math.min(0.24, Math.atan2(pet.vy, horizSpd)));
        pet.pitch += (targetPitch - pet.pitch) * Math.min(1, dt * 7);
      }

      const actualSpd = Math.hypot(pet.vx, pet.vy);
      pet.tailPhase += dt * (4.6 + Math.min(11, actualSpd * 0.065));

      if (actualSpd > currentStage.speed * 1.15 && pet.stareTimer <= 0) {
        pet.wakeTimer -= dt;
        if (pet.wakeTimer <= 0) {
          pet.wakeTimer = 0.12;
          particles.push({
            x: pet.x - pet.facing * (b.halfW * 0.78),
            y: pet.y + (Math.random() - 0.5) * 6,
            vx: -pet.facing * 12,
            vy: -14 - Math.random() * 10,
            size: 2,
            color: 'rgba(186, 230, 253, 0.45)',
            life: 1,
            maxLife: 0.5,
          });
        }
      }

      for (let i = plumes.length - 1; i >= 0; i--) {
        const pl = plumes[i]!;
        pl.life -= dt * 1.1;
        pl.r += (pl.maxR - pl.r) * Math.min(1, dt * 5.5);
        if (pl.life <= 0) plumes.splice(i, 1);
      }

      for (let i = cracks.length - 1; i >= 0; i--) {
        const cr = cracks[i]!;
        cr.life -= dt * 0.55;
        if (cr.life <= 0) cracks.splice(i, 1);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i]!;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.93;
        pt.vy *= 0.93;
        pt.life -= dt / pt.maxLife;
        if (pt.life <= 0) particles.splice(i, 1);
      }

      for (let i = emotes.length - 1; i >= 0; i--) {
        const em = emotes[i]!;
        em.y -= 18 * dt;
        em.life -= dt * 0.88;
        if (em.life <= 0) emotes.splice(i, 1);
      }
      }

      // Draw frame
      ctx!.save();
      if (pet.shakeTimer > 0) {
        ctx!.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
      }

      drawAquariumBackdrop(ctx!, timeSec);

      for (const pl of plumes) {
        const g = ctx!.createRadialGradient(pl.x, pl.y, 1, pl.x, pl.y, pl.r);
        g.addColorStop(0, `rgba(185, 28, 28, ${(pl.life * 0.65).toFixed(3)})`);
        g.addColorStop(1, 'rgba(127, 29, 29, 0)');
        ctx!.fillStyle = g;
        ctx!.beginPath();
        ctx!.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
        ctx!.fill();
      }

      foods.forEach((f) => drawPixelFood(ctx!, f));

      // Draw loyal Remora cleaner fish slightly behind/below grown sharks
      if (currentStage.level >= 3) {
        drawSpriteGrid(ctx!, REMORA_SPRITE, REMORA_PALETTE, remora.x, remora.y, 2, remora.facing < 0);
      }

      drawRealisticShark(ctx!);
      cracks.forEach((cr) => drawGlassCrack(ctx!, cr));

      for (const pt of particles) {
        ctx!.globalAlpha = Math.max(0, pt.life);
        ctx!.fillStyle = pt.color;
        ctx!.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }
      ctx!.globalAlpha = 1;

      ctx!.font = '700 11px "JetBrains Mono", monospace';
      ctx!.textAlign = 'center';
      for (const em of emotes) {
        ctx!.globalAlpha = Math.max(0, Math.min(1, em.life));
        if (em.kind === 'heart') {
          drawSpriteGrid(ctx!, HEART_SPRITE, HEART_PALETTE, em.x, em.y, 2);
        } else if (em.text) {
          ctx!.fillStyle = em.color;
          ctx!.fillText(em.text, Math.round(em.x), Math.round(em.y));
        }
      }
      ctx!.globalAlpha = 1;
      ctx!.restore();
    }

    requestAnimationFrame(step);
  }

  // Cursor curiosity tracking
  root.addEventListener('pointermove', (e) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, a')) {
      cursor.active = false;
      return;
    }
    const rect = root.getBoundingClientRect();
    cursor.x = e.clientX - rect.left;
    cursor.y = e.clientY - rect.top;
    cursor.active = true;
  });

  root.addEventListener('pointerleave', () => {
    cursor.active = false;
  });

  btn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (paused) {
      paused = false;
      updatePauseButton();
    }
    dropSnack();
  });

  pauseBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    paused = !paused;
    needsStaticFrame = true;
    updatePauseButton();
  });

  root.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, a')) return;
    const rect = root.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    if (paused) {
      paused = false;
      updatePauseButton();
    }

    const b = getSwimBounds();
    if (Math.hypot(clickX - pet.x, clickY - pet.y) < Math.max(28, b.halfW * 0.55)) {
      handlePetOrPokeShark();
      return;
    }

    dropSnack(clickX, clickY);
  });

  resetBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    total = 0;
    yours = 0;
    foods.length = 0;
    plumes.length = 0;
    cracks.length = 0;
    try {
      localStorage.setItem(LOCAL_TOTAL_KEY, '0');
      localStorage.setItem(LOCAL_USER_KEY, '0');
    } catch {
      /* ignore */
    }
    pet.idleSeconds = 0;
    pet.stareDuration = 4.6;
    pet.stareTimer = 4.6;
    pet.stareText = 'feed me?';
    pet.stareCooldown = 20;
    emotes.push({ x: pet.x, y: pet.y - 32, kind: 'text', text: 'NEW PUP!', color: '#38bdf8', life: 1.2 });
    if (subEl) subEl.textContent = `Hatched a fresh Baby Pup! Tap ${sharkName} to pet or toss snacks.`;
    renderHud();
  });

  resizeCanvas();
  pet.x = tankW * 0.46;
  pet.y = tankH * 0.48;
  pet.wanderX = tankW * 0.72;
  pet.wanderY = tankH * 0.48;
  crab.x = tankW * 0.3;

  // Refresh Manila day/night lighting periodically every 5 min
  window.setInterval(() => {
    daytime = isManilaDaytime();
    if (lightEl) lightEl.textContent = daytime ? '☀ MNL' : '☾ MNL';
  }, 5 * 60 * 1000);

  if ('ResizeObserver' in window) {
    new ResizeObserver(resizeCanvas).observe(root);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
      },
      { rootMargin: '120px 0px' }
    ).observe(root);
  }

  updatePauseButton();
  renderHud();
  if (hasRemote) {
    void fetchRemoteTotal();
  }
  requestAnimationFrame(step);
}

initFeedTheShark();
