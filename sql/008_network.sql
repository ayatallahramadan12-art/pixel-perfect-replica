create table public.connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> recipient_id)
);
create unique index connections_pair on public.connections (least(requester_id, recipient_id), greatest(requester_id, recipient_id));
create table public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.connections(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.connections to authenticated;
grant update (status) on public.connections to authenticated;
grant select, insert on public.direct_messages to authenticated;
grant all on public.connections, public.direct_messages to service_role;
alter table public.connections enable row level security;
alter table public.direct_messages enable row level security;

create policy "See own connections" on public.connections for select to authenticated
  using (auth.uid() in (requester_id, recipient_id));
create policy "Send request" on public.connections for insert to authenticated
  with check (requester_id = auth.uid() and status = 'pending');
create policy "Accept request" on public.connections for update to authenticated
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
create policy "Remove connection" on public.connections for delete to authenticated
  using (auth.uid() in (requester_id, recipient_id));
create policy "Read messages" on public.direct_messages for select to authenticated
  using (connection_id in (select id from public.connections where status = 'accepted' and auth.uid() in (requester_id, recipient_id)));
create policy "Send messages" on public.direct_messages for insert to authenticated
  with check (sender_id = auth.uid() and connection_id in (select id from public.connections where status = 'accepted' and auth.uid() in (requester_id, recipient_id)));
