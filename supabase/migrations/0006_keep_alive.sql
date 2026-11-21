-- A harmless call that a scheduled job makes every few days, so the free project is never paused for inactivity.
create table if not exists public.keep_alive (id int primary key default 1 check (id = 1), pinged_at timestamptz not null default now());
alter table public.keep_alive enable row level security;
insert into public.keep_alive (id) values (1) on conflict (id) do nothing;

create or replace function public.keep_alive_ping()
returns timestamptz
language sql
volatile
security definer
set search_path = ''
as $$
  update public.keep_alive set pinged_at = now() where id = 1 returning pinged_at;
$$;
revoke execute on function public.keep_alive_ping() from public;
grant execute on function public.keep_alive_ping() to anon;
