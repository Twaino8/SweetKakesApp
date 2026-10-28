-- Her own conversion notes, shown on the Convert screen
alter table public.settings add column custom_conversions jsonb not null default '[]';
