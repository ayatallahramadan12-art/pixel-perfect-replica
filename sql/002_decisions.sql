create table public.decisions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  question text not null,
  options text[] not null check (cardinality(options) >= 2),
  final_choice text,
  created_at timestamptz not null default now()
);
create table public.decision_votes (
  decision_id uuid not null references public.decisions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  choice text not null,
  primary key (decision_id, user_id)
);
grant select, insert, update on public.decisions, public.decision_votes to authenticated;
grant all on public.decisions, public.decision_votes to service_role;
alter table public.decisions enable row level security;
alter table public.decision_votes enable row level security;

create policy "Members read decisions" on public.decisions for select to authenticated
  using (team_id in (select team_id from public.team_members where user_id = auth.uid()));
create policy "Members add decisions" on public.decisions for insert to authenticated
  with check (team_id in (select team_id from public.team_members where user_id = auth.uid()));
create policy "Leader closes decisions" on public.decisions for update to authenticated
  using (team_id in (select id from public.teams where leader_id = auth.uid()));

create policy "Members read votes" on public.decision_votes for select to authenticated
  using (decision_id in (select id from public.decisions));
create policy "Members vote" on public.decision_votes for insert to authenticated
  with check (user_id = auth.uid() and decision_id in (select id from public.decisions where final_choice is null));
create policy "Members change vote" on public.decision_votes for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and decision_id in (select id from public.decisions where final_choice is null));
