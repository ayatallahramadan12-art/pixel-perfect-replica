alter table public.tasks
  add column if not exists priority text not null default 'medium' check (priority in ('high','medium','low')),
  add column if not exists attachment_url text,
  add column if not exists depends_on uuid references public.tasks(id) on delete set null;
alter table public.tasks drop constraint if exists tasks_status_check;
alter table public.tasks add constraint tasks_status_check check (status in ('todo','in_progress','review','completed'));
