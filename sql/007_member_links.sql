drop policy if exists "Members add links" on public.external_links;
create policy "Members add links" on public.external_links for insert to authenticated
  with check (team_id in (select team_id from public.team_members where user_id = auth.uid()));
drop policy if exists "Members delete links" on public.external_links;
create policy "Members delete links" on public.external_links for delete to authenticated
  using (team_id in (select team_id from public.team_members where user_id = auth.uid()));
