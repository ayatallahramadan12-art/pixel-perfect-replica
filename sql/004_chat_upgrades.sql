alter table public.team_messages
  add column if not exists reply_to uuid references public.team_messages(id) on delete set null,
  add column if not exists pinned boolean not null default false,
  add column if not exists file_url text;
grant update (pinned) on public.team_messages to authenticated;
drop policy if exists "Members pin messages" on public.team_messages;
create policy "Members pin messages" on public.team_messages for update to authenticated
  using (team_id in (select team_id from public.team_members where user_id = auth.uid()));
