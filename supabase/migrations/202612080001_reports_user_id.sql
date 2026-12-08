alter table public.reports
  add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists idx_reports_user_id_created_at
  on public.reports (user_id, created_at desc);
