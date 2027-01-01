create or replace function public.reset_agreements()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.team_members set agreed_at = null where team_id = new.team_id;
  return new;
end;
$$;
revoke execute on function public.reset_agreements() from public, anon, authenticated;
drop trigger if exists team_rules_reset on public.team_rules;
create trigger team_rules_reset after insert or update on public.team_rules
  for each row execute function public.reset_agreements();
