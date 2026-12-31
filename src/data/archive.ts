export interface InfluenceGroup {
  readonly category: string;
  readonly works: readonly string[];
  readonly note: string;
}

export const EPIGRAPH = {
  quote:
    "If I am worth anything later, I am worth something now. For wheat is wheat, even if people think it's grass in the beginning.",
  author: 'Vincent van Gogh',
} as const;

export const CREATIVE_CRAFT = {
  lead:
    'Alongside backend code and databases, I keep an archive of visual craft, creative programming, and worlds that shape how I think about atmosphere and design.',
  disciplines: [
    'Pixel art & retro graphics',
    'ASCII art with genuine craft',
    'Digital illustration',
    'Character & creature design',
    'Typography & visual experimentation',
    'Creative programming',
  ],
  indieGameGoal: {
    title: 'Long-Term Ambition: An Indie Pixel-Art Game',
    status: 'Future Personal Goal',
    body:
      "One of my long-term personal goals is to design and build an indie pixel-art game on my own—not as a finished claim today, but as a craft I want to grow into across programming, pixel assets, atmosphere, and game design. I'm drawn to retro and arcade-inspired games that build memorable worlds and quiet storytelling through restraint.",
  },
} as const;

/**
 * Small ASCII creature sprite (shortfin mako) kept subtle as a tiny inline sprite.
 */
export const SHARK_SPRITE = {
  label: 'Shortfin mako sprite',
  art: String.raw`    /|
><==|==>`,
} as const;

export const INFLUENCES: readonly InfluenceGroup[] = [
  {
    category: 'Manga & Literature',
    works: ['BLAME! (Tsutomu Nihei)', 'Neuromancer (William Gibson)'],
    note: 'Vast quiet architecture, isolation, and worlds that explain themselves through space rather than exposition.',
  },
  {
    category: 'Film & Animation',
    works: [
      'Blade Runner',
      'Ghost in the Shell',
      'Serial Experiments Lain',
      'The Matrix',
      'Neon Genesis Evangelion',
      'Tron',
    ],
    note: 'Identity, systems, atmosphere, and the uneasy boundary between human feeling and technology.',
  },
  {
    category: 'Games & Characters',
    works: [
      'Retro & pixel-art atmospheric games',
      'Leon Scott Kennedy (Resident Evil)',
      'Cloud Strife (Final Fantasy VII)',
    ],
    note: 'Character-driven worlds, deliberate pacing, and visual craft built within tight technical limits.',
  },
] as const;
