-- Run once in your Supabase SQL Editor to enable the global "Feed the Shark" counter.
-- Then set PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_ANON_KEY in .env (and Vercel Environment Variables).

create table if not exists public.site_counters (
  key text primary key,
  count bigint not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.site_counters (key, count)
values ('shark_feeds', 0)
on conflict (key) do nothing;

alter table public.site_counters enable row level security;

grant select on public.site_counters to anon, authenticated;

-- Allow anyone to read the counter
drop policy if exists "Allow public read of site_counters" on public.site_counters;
create policy "Allow public read of site_counters"
  on public.site_counters
  for select
  to anon, authenticated
  using (true);

-- Atomic, abuse-capped RPC function (clamps each batch delta between 1 and 20)
create or replace function public.increment_shark_feeds(delta integer default 1)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  safe_delta integer := greatest(1, least(coalesce(delta, 1), 20));
  next_total bigint;
begin
  update public.site_counters
  set count = count + safe_delta,
      updated_at = now()
  where key = 'shark_feeds'
  returning count into next_total;

  return coalesce(next_total, 0);
end;
$$;

revoke all on function public.increment_shark_feeds(integer) from public;
grant execute on function public.increment_shark_feeds(integer) to anon, authenticated;
