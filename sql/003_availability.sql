create table public.availability (
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  day smallint not null check (day between 0 and 6),
  from_time time not null,
  to_time time not null check (to_time > from_time),
  primary key (team_id, user_id, day)
);
grant select, insert, update, delete on public.availability to authenticated;
grant all on public.availability to service_role;
alter table public.availability enable row level security;
create policy "Members read availability" on public.availability for select to authenticated
  using (team_id in (select team_id from public.team_members where user_id = auth.uid()));
create policy "Own availability" on public.availability for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and team_id in (select team_id from public.team_members where user_id = auth.uid()));
