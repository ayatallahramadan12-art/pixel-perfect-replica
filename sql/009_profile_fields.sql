alter table public.profiles
  add column if not exists headline text not null default '',
  add column if not exists education text not null default '',
  add column if not exists experience text not null default '',
  add column if not exists availability text not null default '';
grant update (headline, education, experience, availability) on public.profiles to authenticated;
