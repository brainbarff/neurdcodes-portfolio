export interface SupabaseConfig {
  readonly url: string;
  readonly key: string;
}

export function readSupabaseConfig(el: HTMLElement): SupabaseConfig | null {
  const url = (el.dataset.supabaseUrl || '').replace(/\/+$/, '');
  const key = el.dataset.supabaseKey || '';
  if (!url || !key) return null;
  return { url, key };
}

export function buildSupabaseHeaders(
  key: string,
  options: { json?: boolean; preferReturn?: boolean } = {}
): Record<string, string> {
  const headers: Record<string, string> = { apikey: key };
  // Modern sb_publishable_ keys authenticate via apikey; legacy JWT anon keys also pass Authorization.
  if (!key.startsWith('sb_publishable_')) {
    headers.Authorization = `Bearer ${key}`;
  }
  if (options.json) headers['Content-Type'] = 'application/json';
  if (options.preferReturn) headers.Prefer = 'return=representation';
  return headers;
}

export async function supabaseGet<T>(cfg: SupabaseConfig, path: string): Promise<T> {
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    headers: buildSupabaseHeaders(cfg.key),
  });
  if (!res.ok) throw new Error(`Supabase GET ${path} failed (${res.status})`);
  return (await res.json()) as T;
}

export async function supabaseInsert<T>(
  cfg: SupabaseConfig,
  table: string,
  payload: Record<string, unknown>
): Promise<T> {
  const res = await fetch(`${cfg.url}/rest/v1/${table}`, {
    method: 'POST',
    headers: buildSupabaseHeaders(cfg.key, { json: true, preferReturn: true }),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Supabase INSERT ${table} failed (${res.status})`);
  return (await res.json()) as T;
}

export async function supabaseRpc<T>(
  cfg: SupabaseConfig,
  fnName: string,
  args: Record<string, unknown>
): Promise<T> {
  const res = await fetch(`${cfg.url}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    headers: buildSupabaseHeaders(cfg.key, { json: true }),
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`Supabase RPC ${fnName} failed (${res.status})`);
  return (await res.json()) as T;
}
