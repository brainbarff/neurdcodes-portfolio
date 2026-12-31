-- Applied to Supabase project neurdcodes-portfolio (jjhxjntopyrholuumjdf)
-- Powers the live "Message in a Bottle" Visitor Guestbook in /lab.

create table if not exists public.guestbook_bottles (
  id bigint generated always as identity primary key,
  author text not null check (char_length(trim(author)) between 1 and 32),
  message text not null check (char_length(trim(message)) between 1 and 220),
  tag text not null default 'bottle' check (tag in ('bottle', 'dev', 'shark', 'wave')),
  created_at timestamptz not null default now()
);

create index if not exists idx_guestbook_bottles_created_at
  on public.guestbook_bottles (created_at desc);

alter table public.guestbook_bottles enable row level security;

grant select, insert on public.guestbook_bottles to anon, authenticated;
grant usage, select on sequence public.guestbook_bottles_id_seq to anon, authenticated;

drop policy if exists "Allow public read of guestbook_bottles" on public.guestbook_bottles;
create policy "Allow public read of guestbook_bottles"
  on public.guestbook_bottles
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public insert of guestbook_bottles" on public.guestbook_bottles;
create policy "Allow public insert of guestbook_bottles"
  on public.guestbook_bottles
  for insert
  to anon, authenticated
  with check (
    char_length(trim(author)) between 1 and 32
    and char_length(trim(message)) between 1 and 220
    and tag in ('bottle', 'dev', 'shark', 'wave')
  );
