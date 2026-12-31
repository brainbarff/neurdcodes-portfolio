import { readSupabaseConfig, supabaseGet, supabaseInsert } from './lib/supabase-rest';

interface BottleEntry {
  id: number;
  author: string;
  message: string;
  tag: 'bottle' | 'dev' | 'shark' | 'wave';
  created_at: string;
}

const LOCAL_BOTTLES_KEY = 'neurdcodes-guestbook-bottles';
const COOLDOWN_KEY = 'neurdcodes-guestbook-last-post';
const COOLDOWN_MS = 30_000;

const TAG_META: Record<BottleEntry['tag'], { glyph: string; label: string }> = {
  bottle: { glyph: '🍾', label: 'DRIFT' },
  dev: { glyph: '⌘', label: 'DEV' },
  shark: { glyph: '🦈', label: 'SHARK' },
  wave: { glyph: '≈', label: 'WAVE' },
};

function formatBottleDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'just now';
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(d);
  } catch {
    return 'just now';
  }
}

function initGuestbook(): void {
  const root = document.querySelector<HTMLElement>('[data-guestbook]');
  if (!root) return;

  const supabaseCfg = readSupabaseConfig(root);

  const form = root.querySelector<HTMLFormElement>('[data-gb-form]');
  const authorInput = root.querySelector<HTMLInputElement>('[data-gb-author]');
  const messageInput = root.querySelector<HTMLTextAreaElement>('[data-gb-message]');
  const honeypotInput = root.querySelector<HTMLInputElement>('[data-gb-hp]');
  const authorHint = root.querySelector<HTMLElement>('[data-gb-author-hint]');
  const messageHint = root.querySelector<HTMLElement>('[data-gb-message-hint]');
  const charCountEl = root.querySelector<HTMLElement>('[data-gb-char-count]');
  const statusEl = root.querySelector<HTMLElement>('[data-gb-status]');
  const submitBtn = root.querySelector<HTMLButtonElement>('[data-gb-submit]');
  const listEl = root.querySelector<HTMLUListElement>('[data-gb-list]');
  const countEl = root.querySelector<HTMLElement>('[data-gb-count]');
  const modeEl = root.querySelector<HTMLElement>('[data-gb-mode]');

  if (!form || !authorInput || !messageInput || !listEl) return;

  function loadLocalBottles(): BottleEntry[] {
    try {
      const raw = localStorage.getItem(LOCAL_BOTTLES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as BottleEntry[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLocalBottles(entries: BottleEntry[]): void {
    try {
      localStorage.setItem(LOCAL_BOTTLES_KEY, JSON.stringify(entries.slice(0, 30)));
    } catch {
      /* ignore */
    }
  }

  function setStatus(text: string, isError = false): void {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.dataset.state = isError ? 'error' : 'ok';
  }

  function renderBottles(entries: BottleEntry[]): void {
    listEl!.textContent = '';

    if (countEl) {
      countEl.textContent = `${entries.length} ${entries.length === 1 ? 'bottle' : 'bottles'} washed ashore`;
    }

    if (entries.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'bottle-empty';
      empty.textContent = 'No bottles ashore yet — be the first to toss a note into the lab.';
      listEl!.appendChild(empty);
      return;
    }

    for (const item of entries) {
      const li = document.createElement('li');
      li.className = 'bottle-card';

      const head = document.createElement('div');
      head.className = 'bottle-card__head';

      const who = document.createElement('div');
      who.className = 'bottle-card__who';

      const badge = document.createElement('span');
      const meta = TAG_META[item.tag] ?? TAG_META.bottle;
      badge.className = `bottle-card__tag bottle-card__tag--${item.tag}`;
      badge.textContent = `${meta.glyph} ${meta.label}`;

      const name = document.createElement('strong');
      name.className = 'bottle-card__author';
      name.textContent = item.author;

      who.append(badge, name);

      const time = document.createElement('time');
      time.className = 'bottle-card__date';
      time.dateTime = item.created_at;
      time.textContent = formatBottleDate(item.created_at);

      head.append(who, time);

      const body = document.createElement('p');
      body.className = 'bottle-card__msg';
      body.textContent = item.message;

      li.append(head, body);
      listEl!.appendChild(li);
    }
  }

  let currentBottles: BottleEntry[] = [];

  async function fetchBottles(): Promise<void> {
    if (!supabaseCfg) {
      currentBottles = loadLocalBottles();
      renderBottles(currentBottles);
      return;
    }

    try {
      const rows = await supabaseGet<BottleEntry[]>(
        supabaseCfg,
        'guestbook_bottles?select=id,author,message,tag,created_at&order=created_at.desc&limit=30'
      );
      currentBottles = Array.isArray(rows) ? rows : [];
      if (modeEl) modeEl.textContent = 'GLOBAL';
      renderBottles(currentBottles);
    } catch {
      if (modeEl) modeEl.textContent = 'LOCAL';
      currentBottles = loadLocalBottles();
      renderBottles(currentBottles);
    }
  }

  function validateAuthor(): boolean {
    const val = authorInput!.value.trim();
    if (val.length === 0) {
      authorInput!.setAttribute('aria-invalid', 'true');
      if (authorHint) authorHint.textContent = 'Please enter a name or handle (1–32 characters).';
      return false;
    }
    authorInput!.removeAttribute('aria-invalid');
    if (authorHint) authorHint.textContent = 'Up to 32 characters.';
    return true;
  }

  function validateMessage(): boolean {
    const val = messageInput!.value.trim();
    if (val.length === 0) {
      messageInput!.setAttribute('aria-invalid', 'true');
      if (messageHint) messageHint.textContent = 'Please write a short note (1–220 characters).';
      return false;
    }
    messageInput!.removeAttribute('aria-invalid');
    if (messageHint) messageHint.textContent = 'Public note (1–220 characters). Keep it respectful.';
    return true;
  }

  // Validate on blur (contextual) and clear errors on input (non-intrusive)
  authorInput.addEventListener('blur', () => {
    if (authorInput.value.length > 0 || authorInput.getAttribute('aria-invalid') === 'true') {
      validateAuthor();
    }
  });
  authorInput.addEventListener('input', () => {
    if (authorInput.getAttribute('aria-invalid') === 'true' && authorInput.value.trim().length > 0) {
      validateAuthor();
    }
  });

  messageInput.addEventListener('blur', () => {
    if (messageInput.value.length > 0 || messageInput.getAttribute('aria-invalid') === 'true') {
      validateMessage();
    }
  });
  messageInput.addEventListener('input', () => {
    if (charCountEl) charCountEl.textContent = `${messageInput.value.length} / 220`;
    if (messageInput.getAttribute('aria-invalid') === 'true' && messageInput.value.trim().length > 0) {
      validateMessage();
    }
  });

  let submitting = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;

    // Silent honeypot filter for bots
    if (honeypotInput && honeypotInput.value.trim().length > 0) {
      form.reset();
      setStatus('Bottle tossed into the tide!');
      return;
    }

    const okAuthor = validateAuthor();
    const okMsg = validateMessage();
    if (!okAuthor) {
      authorInput.focus();
      setStatus('Please add your name or handle before tossing a bottle.', true);
      return;
    }
    if (!okMsg) {
      messageInput.focus();
      setStatus('Please write a short message before tossing a bottle.', true);
      return;
    }

    // Soft client-side rate limit (30s)
    try {
      const last = Number.parseInt(localStorage.getItem(COOLDOWN_KEY) || '0', 10);
      const waitMs = COOLDOWN_MS - (Date.now() - last);
      if (waitMs > 0) {
        setStatus(`Give the tide ${Math.ceil(waitMs / 1000)}s before tossing another bottle.`, true);
        return;
      }
    } catch {
      /* ignore */
    }

    const author = authorInput.value.trim().slice(0, 32);
    const message = messageInput.value.trim().slice(0, 220);
    const checkedTag = form.querySelector<HTMLInputElement>('input[name="tag"]:checked')?.value;
    const tag: BottleEntry['tag'] =
      checkedTag === 'dev' || checkedTag === 'shark' || checkedTag === 'wave' ? checkedTag : 'bottle';

    submitting = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Tossing…';
    }
    setStatus('Sending your bottle out to sea…');

    try {
      if (supabaseCfg) {
        const inserted = await supabaseInsert<BottleEntry[]>(supabaseCfg, 'guestbook_bottles', {
          author,
          message,
          tag,
        });
        const entry = inserted[0] ?? {
          id: Date.now(),
          author,
          message,
          tag,
          created_at: new Date().toISOString(),
        };
        currentBottles = [entry, ...currentBottles].slice(0, 30);
        renderBottles(currentBottles);
      } else {
        const entry: BottleEntry = {
          id: Date.now(),
          author,
          message,
          tag,
          created_at: new Date().toISOString(),
        };
        currentBottles = [entry, ...currentBottles].slice(0, 30);
        saveLocalBottles(currentBottles);
        renderBottles(currentBottles);
      }

      try {
        localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      } catch {
        /* ignore */
      }

      form.reset();
      if (charCountEl) charCountEl.textContent = '0 / 220';
      authorInput.removeAttribute('aria-invalid');
      messageInput.removeAttribute('aria-invalid');
      setStatus('Your bottle washed ashore! Thanks for visiting.');
    } catch {
      setStatus('Could not reach the guestbook right now. Please try again in a moment.', true);
    } finally {
      submitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Toss Bottle';
      }
    }
  });

  void fetchBottles();
}

initGuestbook();
