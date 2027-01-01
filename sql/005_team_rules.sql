create table public.team_rules (
  team_id uuid primary key references public.teams(id) on delete cascade,
  communication text not null default '',
  meetings text not null default '',
  decisions text not null default '',
  commitment text not null default ''
);
grant select, insert, update on public.team_rules to authenticated;
grant all on public.team_rules to service_role;
alter table public.team_rules enable row level security;
create policy "Members read rules" on public.team_rules for select to authenticated
  using (team_id in (select team_id from public.team_members where user_id = auth.uid()));
create policy "Leader writes rules" on public.team_rules for all to authenticated
  using (team_id in (select id from public.teams where leader_id = auth.uid()))
  with check (team_id in (select id from public.teams where leader_id = auth.uid()));
