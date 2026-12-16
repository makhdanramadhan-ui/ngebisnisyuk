-- Persistent per-plan AI assistant sessions with rolling summary (auto-compaction).

create table if not exists public.assistant_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  report_id text references public.reports(id) on delete cascade,
  online_plan_id text references public.online_plans(id) on delete cascade,
  messages jsonb not null default '[]'::jsonb,
  summary text not null default '',
  compacted_count integer not null default 0 check (compacted_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assistant_sessions_one_plan check (num_nonnulls(report_id, online_plan_id) = 1),
  constraint assistant_sessions_user_report_key unique (user_id, report_id),
  constraint assistant_sessions_user_online_plan_key unique (user_id, online_plan_id)
);

alter table public.assistant_sessions enable row level security;

drop policy if exists "assistant_sessions_owner_all" on public.assistant_sessions;
create policy "assistant_sessions_owner_all"
  on public.assistant_sessions
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
