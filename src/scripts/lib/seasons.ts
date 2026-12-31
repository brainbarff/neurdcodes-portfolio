export type ActiveSeason =
  | 'none'
  | 'halloween'
  | 'christmas'
  | 'new-year'
  | 'cny'
  | 'birthday'
  | 'valentines'
  | 'ph-day'
  | 'spring'
  | 'summer'
  | 'autumn'
  | 'winter';

export type SeasonPreference = 'auto' | ActiveSeason;

export interface SeasonMeta {
  readonly id: ActiveSeason;
  readonly label: string;
  readonly shortLabel: string;
  readonly icon: string;
  readonly group: 'base' | 'holiday' | 'season';
  readonly dates: string;
}

export const SEASON_STORAGE_KEY = 'neurdcodes-season-pref';

export const SEASON_CATALOG: readonly SeasonMeta[] = [
  { id: 'none', label: 'Classic HUD', shortLabel: 'Classic', icon: '○', group: 'base', dates: 'No seasonal FX' },
  { id: 'birthday', label: "Luiz's Birthday", shortLabel: 'Birthday', icon: '🎂', group: 'holiday', dates: 'Mar 23' },
  { id: 'halloween', label: 'Halloween', shortLabel: 'Halloween', icon: '☠', group: 'holiday', dates: 'Oct 24–Nov 2' },
  { id: 'christmas', label: 'Christmas', shortLabel: 'Christmas', icon: '🎁', group: 'holiday', dates: 'Dec 15–26' },
  { id: 'new-year', label: "New Year's", shortLabel: 'New Year', icon: '✦', group: 'holiday', dates: 'Dec 30–Jan 3' },
  { id: 'cny', label: 'Chinese New Year', shortLabel: 'Lunar NY', icon: '🏮', group: 'holiday', dates: 'Lunar Calendar' },
  { id: 'valentines', label: "Valentine's Day", shortLabel: 'Valentine', icon: '♥', group: 'holiday', dates: 'Feb 13–15' },
  { id: 'ph-day', label: 'PH Independence', shortLabel: 'PH Day', icon: '☀', group: 'holiday', dates: 'Jun 12' },
  { id: 'spring', label: 'Spring', shortLabel: 'Spring', icon: '❀', group: 'season', dates: 'Mar–May' },
  { id: 'summer', label: 'Summer', shortLabel: 'Summer', icon: '☼', group: 'season', dates: 'Jun–Aug' },
  { id: 'autumn', label: 'Autumn', shortLabel: 'Autumn', icon: '🍂', group: 'season', dates: 'Sep–Nov' },
  { id: 'winter', label: 'Winter', shortLabel: 'Winter', icon: '❄', group: 'season', dates: 'Dec–Feb' },
] as const;

// Exact Lunar New Year dates (month, day) in Asia/Manila for 2025–2035
const CNY_DATES: Record<number, readonly [number, number]> = {
  2025: [1, 29],
  2026: [2, 17],
  2027: [2, 6],
  2028: [1, 26],
  2029: [2, 13],
  2030: [2, 3],
  2031: [1, 23],
  2032: [2, 11],
  2033: [1, 31],
  2034: [2, 19],
  2035: [2, 8],
};

function getManilaCalendarDate(now = new Date()): { year: number; month: number; day: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(now);
    const year = Number(parts.find((p) => p.type === 'year')?.value ?? now.getFullYear());
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? now.getMonth() + 1);
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? now.getDate());
    return { year, month, day };
  } catch {
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  }
}

function isWithinCnyWindow(year: number, month: number, day: number): boolean {
  const cny = CNY_DATES[year];
  if (!cny) return false;
  const currentUtc = Date.UTC(year, month - 1, day);
  const cnyUtc = Date.UTC(year, cny[0] - 1, cny[1]);
  const diffDays = Math.round((currentUtc - cnyUtc) / 86_400_000);
  // Active from Lunar New Year's Eve (-1) through +3 days
  return diffDays >= -1 && diffDays <= 3;
}

export function resolveAutoSeason(now = new Date()): ActiveSeason {
  const { year, month, day } = getManilaCalendarDate(now);

  // 1. Highest priority: Luiz's Birthday (March 23)
  if (month === 3 && day === 23) return 'birthday';

  // 2. Major Calendar Holidays
  if ((month === 12 && day >= 30) || (month === 1 && day <= 3)) return 'new-year';
  if (month === 12 && day >= 15 && day <= 26) return 'christmas';
  if ((month === 10 && day >= 24) || (month === 11 && day <= 2)) return 'halloween';
  if (isWithinCnyWindow(year, month, day)) return 'cny';
  if (month === 2 && day >= 13 && day <= 15) return 'valentines';
  if (month === 6 && day === 12) return 'ph-day';

  // 3. Fallback: Subtle Calendar Seasons
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

export function isValidSeasonPref(value: string | null): value is SeasonPreference {
  if (value === 'auto') return true;
  return SEASON_CATALOG.some((s) => s.id === value);
}

export function getSeasonMeta(id: ActiveSeason): SeasonMeta {
  return SEASON_CATALOG.find((s) => s.id === id) ?? SEASON_CATALOG[0]!;
}

export function getStoredSeasonPreference(): SeasonPreference {
  try {
    const raw = localStorage.getItem(SEASON_STORAGE_KEY);
    if (isValidSeasonPref(raw)) return raw;
  } catch {
    /* ignore */
  }
  return 'auto';
}

export function getActiveSeason(): ActiveSeason {
  const attr = document.documentElement.dataset.season;
  if (attr && SEASON_CATALOG.some((s) => s.id === attr)) {
    return attr as ActiveSeason;
  }
  const pref = getStoredSeasonPreference();
  return pref === 'auto' ? resolveAutoSeason() : pref;
}

export function applySeasonPreference(pref: SeasonPreference, persist = true): ActiveSeason {
  const active: ActiveSeason = pref === 'auto' ? resolveAutoSeason() : pref;
  document.documentElement.dataset.season = active;
  document.documentElement.dataset.seasonMode = pref === 'auto' ? 'auto' : 'manual';

  if (persist) {
    try {
      localStorage.setItem(SEASON_STORAGE_KEY, pref);
    } catch {
      /* ignore */
    }
  }

  window.dispatchEvent(
    new CustomEvent('neurdcodes:season-change', {
      detail: { active, pref },
    })
  );

  return active;
}
