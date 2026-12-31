interface GitHubProfile {
  public_repos?: number;
  followers?: number;
  following?: number;
}

interface GitHubEvent {
  type: string;
  repo?: { name?: string };
  created_at?: string;
  payload?: {
    head?: string;
    ref?: string;
    ref_type?: string;
    action?: string;
    commits?: { sha?: string; message?: string }[];
    pull_request?: { number?: number; title?: string; html_url?: string };
  };
}

interface GitHubRepo {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  pushed_at: string;
}

interface FeedItem {
  badge: string;
  repo: string;
  message: string;
  date: string;
  url: string;
}

interface CachedTelemetry {
  ts: number;
  repos: number | null;
  followers: number | null;
  following: number | null;
  items: FeedItem[];
  sourceNote: string;
}

const CACHE_KEY = 'neurdcodes-gh-telemetry-v1';
const CACHE_TTL_MS = 10 * 60 * 1000;

function formatRelativeTime(isoDate: string): string {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.round((ts - Date.now()) / 1000);
  const abs = Math.abs(diffSec);

  const rtf =
    typeof Intl !== 'undefined' && 'RelativeTimeFormat' in Intl
      ? new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'narrow' })
      : null;

  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];

  for (const [unit, secs] of units) {
    if (abs >= secs) {
      const val = Math.round(diffSec / secs);
      return rtf ? rtf.format(val, unit) : `${Math.abs(val)}${unit[0]} ago`;
    }
  }
  return 'just now';
}

function shortRepoName(fullName: string, user: string): string {
  const prefix = `${user.toLowerCase()}/`;
  return fullName.toLowerCase().startsWith(prefix) ? fullName.slice(prefix.length) : fullName;
}

function buildItemsFromEvents(events: GitHubEvent[], user: string): FeedItem[] {
  const out: FeedItem[] = [];
  const seen = new Set<string>();

  for (const ev of events) {
    if (out.length >= 5) break;
    const fullRepo = ev.repo?.name ?? `${user}/repo`;
    const repo = shortRepoName(fullRepo, user);
    const date = ev.created_at ?? '';

    if (ev.type === 'PushEvent') {
      const commits = ev.payload?.commits ?? [];
      if (commits.length > 0) {
        for (let i = commits.length - 1; i >= 0 && out.length < 5; i--) {
          const c = commits[i];
          const sha = (c?.sha ?? '').slice(0, 7);
          const msg = (c?.message ?? '').split('\n')[0]?.trim() || 'Pushed updates';
          const key = `${repo}:${sha || msg}`;
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({
            badge: sha || 'push',
            repo,
            message: msg,
            date,
            url: sha ? `https://github.com/${fullRepo}/commit/${c?.sha}` : `https://github.com/${fullRepo}`,
          });
        }
      } else {
        const sha = (ev.payload?.head ?? '').slice(0, 7);
        const branch = (ev.payload?.ref ?? '').replace('refs/heads/', '');
        const key = `${repo}:${sha || date}`;
        if (!seen.has(key)) {
          seen.add(key);
          out.push({
            badge: sha || 'push',
            repo,
            message: branch ? `Pushed to ${branch}` : 'Pushed new commits',
            date,
            url: sha ? `https://github.com/${fullRepo}/commit/${ev.payload?.head}` : `https://github.com/${fullRepo}`,
          });
        }
      }
    } else if (ev.type === 'PullRequestEvent' && ev.payload?.pull_request) {
      const pr = ev.payload.pull_request;
      const key = `pr:${repo}:${pr.number}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push({
          badge: `PR #${pr.number ?? ''}`.trim(),
          repo,
          message: pr.title || `Pull request ${ev.payload.action ?? ''}`.trim(),
          date,
          url: pr.html_url || `https://github.com/${fullRepo}`,
        });
      }
    } else if (ev.type === 'CreateEvent') {
      const refType = ev.payload?.ref_type ?? 'repo';
      const key = `create:${repo}:${ev.payload?.ref ?? refType}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push({
          badge: refType === 'repository' ? 'new' : refType,
          repo,
          message:
            refType === 'repository'
              ? 'Created repository'
              : `Created ${refType} ${ev.payload?.ref ?? ''}`.trim(),
          date,
          url: `https://github.com/${fullRepo}`,
        });
      }
    }
  }

  return out;
}

function buildItemsFromRepos(repos: GitHubRepo[]): FeedItem[] {
  return repos.slice(0, 5).map((r) => ({
    badge: (r.language || 'repo').slice(0, 7),
    repo: r.name,
    message: r.description?.trim() || 'Public repository on GitHub',
    date: r.pushed_at,
    url: r.html_url,
  }));
}

function renderTelemetry(
  root: HTMLElement,
  payload: CachedTelemetry,
  fromCache: boolean
): void {
  const reposEl = root.querySelector<HTMLElement>('[data-gh-repos]');
  const followersEl = root.querySelector<HTMLElement>('[data-gh-followers]');
  const followingEl = root.querySelector<HTMLElement>('[data-gh-following]');
  const listEl = root.querySelector<HTMLElement>('[data-gh-list]');
  const statusEl = root.querySelector<HTMLElement>('[data-gh-status]');

  if (reposEl && payload.repos !== null) reposEl.textContent = String(payload.repos);
  if (followersEl && payload.followers !== null) followersEl.textContent = String(payload.followers);
  if (followingEl && payload.following !== null) followingEl.textContent = String(payload.following);

  if (listEl) {
    listEl.innerHTML = '';
    if (payload.items.length === 0) {
      const li = document.createElement('li');
      li.className = 'gh-telemetry__row';
      li.innerHTML =
        '<span class="gh-telemetry__sha">github</span><span class="gh-telemetry__msg">Public activity is available directly on github.com.</span><span class="gh-telemetry__time">—</span>';
      listEl.appendChild(li);
    } else {
      for (const item of payload.items) {
        const li = document.createElement('li');
        li.className = 'gh-telemetry__item';

        const link = document.createElement('a');
        link.className = 'gh-telemetry__row';
        link.href = item.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';

        const sha = document.createElement('span');
        sha.className = 'gh-telemetry__sha';
        sha.textContent = item.badge;

        const repo = document.createElement('span');
        repo.className = 'gh-telemetry__repo';
        repo.textContent = `${item.repo}:`;

        const msg = document.createElement('span');
        msg.className = 'gh-telemetry__msg';
        msg.textContent = item.message;

        const time = document.createElement('span');
        time.className = 'gh-telemetry__time';
        time.textContent = formatRelativeTime(item.date);

        link.append(sha, repo, msg, time);
        li.appendChild(link);
        listEl.appendChild(li);
      }
    }
  }

  if (statusEl) {
    statusEl.textContent = fromCache ? `${payload.sourceNote} (cached)` : payload.sourceNote;
  }
}

function initGitHubTelemetry(): void {
  const root = document.querySelector<HTMLElement>('[data-gh-telemetry]');
  if (!root) return;

  const user = root.dataset.ghUser || 'brainbarff';

  // Serve cached telemetry immediately if fresh
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CachedTelemetry;
      if (parsed && Date.now() - parsed.ts < CACHE_TTL_MS && Array.isArray(parsed.items)) {
        renderTelemetry(root, parsed, true);
        return;
      }
    }
  } catch {
    /* ignore storage error */
  }

  let started = false;

  async function load(): Promise<void> {
    if (started) return;
    started = true;

    try {
      const headers = { Accept: 'application/vnd.github+json' };
      const [profileRes, eventsRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${encodeURIComponent(user)}`, { headers }),
        fetch(`https://api.github.com/users/${encodeURIComponent(user)}/events/public?per_page=30`, { headers }),
        fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?sort=pushed&per_page=6`, { headers }),
      ]);

      const profile: GitHubProfile = profileRes.ok ? ((await profileRes.json()) as GitHubProfile) : {};
      const events: GitHubEvent[] = eventsRes.ok ? ((await eventsRes.json()) as GitHubEvent[]) : [];
      const repos: GitHubRepo[] = reposRes.ok ? ((await reposRes.json()) as GitHubRepo[]) : [];

      let items = buildItemsFromEvents(events, user);
      let sourceNote = 'Live · GitHub commit stream';

      // If 90-day public event stream has fewer than 3 entries, blend/fallback with recently pushed repos
      if (items.length < 3 && repos.length > 0) {
        const repoItems = buildItemsFromRepos(repos);
        const existingRepos = new Set(items.map((i) => i.repo));
        for (const r of repoItems) {
          if (items.length >= 5) break;
          if (!existingRepos.has(r.repo)) items.push(r);
        }
        if (events.length === 0) sourceNote = 'Live · Recently updated repositories';
      }

      const payload: CachedTelemetry = {
        ts: Date.now(),
        repos: typeof profile.public_repos === 'number' ? profile.public_repos : null,
        followers: typeof profile.followers === 'number' ? profile.followers : null,
        following: typeof profile.following === 'number' ? profile.following : null,
        items,
        sourceNote,
      };

      renderTelemetry(root!, payload, false);

      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(payload));
      } catch {
        /* ignore */
      }
    } catch {
      const fallback: CachedTelemetry = {
        ts: Date.now(),
        repos: null,
        followers: null,
        following: null,
        items: [
          {
            badge: 'repo',
            repo: 'git-tutorial',
            message: 'View repositories and commit history directly on GitHub',
            date: '',
            url: `https://github.com/${user}`,
          },
        ],
        sourceNote: 'GitHub API unavailable right now',
      };
      renderTelemetry(root!, fallback, false);
    }
  }

  // Defer fetch until the Projects section nears the viewport so initial paint stays instant
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          void load();
        }
      },
      { rootMargin: '280px 0px' }
    );
    observer.observe(root);
  } else {
    void load();
  }
}

initGitHubTelemetry();
