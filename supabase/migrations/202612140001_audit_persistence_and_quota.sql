-- Additive migration: account-scoped online plans, report lifecycle metadata,
-- revocable immutable public share snapshots, and atomic quota consumption.

alter table public.reports
  add column if not exists title text,
  add column if not exists is_favorite boolean not null default false,
  add column if not exists is_archived boolean not null default false,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists source_report_id text references public.reports(id) on delete set null,
  add column if not exists extras jsonb not null default '{}'::jsonb,
  add column if not exists osm_meta jsonb;

create index if not exists idx_reports_user_archived_updated
  on public.reports (user_id, is_archived, is_favorite desc, updated_at desc);

create table if not exists public.online_plans (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  business_idea text not null,
  niche_id text not null,
  niche_label text not null,
  platform text not null,
  analysis jsonb not null,
  extras jsonb not null default '{}'::jsonb,
  is_favorite boolean not null default false,
  is_archived boolean not null default false,
  source_plan_id text references public.online_plans(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_online_plans_user_list
  on public.online_plans (user_id, is_archived, is_favorite desc, updated_at desc);

create table if not exists public.report_shares (
  token text primary key,
  plan_type text not null check (plan_type in ('offline', 'online')),
  source_id text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  snapshot_payload jsonb not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists idx_report_shares_owner_source
  on public.report_shares (owner_id, plan_type, source_id, created_at desc);

alter table public.online_plans enable row level security;
alter table public.report_shares enable row level security;

drop policy if exists "reports_owner_all" on public.reports;
create policy "reports_owner_all"
  on public.reports
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "online_plans_owner_all" on public.online_plans;
create policy "online_plans_owner_all"
  on public.online_plans
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "report_shares_owner_all" on public.report_shares;
create policy "report_shares_owner_all"
  on public.report_shares
  for all
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create or replace function public.consume_quota(
  p_ip_hash text,
  p_limit integer,
  p_window_seconds integer default 3600
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_limit is null or p_limit <= 0 then
    return false;
  end if;

  perform pg_advisory_xact_lock(hashtext(p_ip_hash));

  select count(*)
    into v_count
    from public.ai_usage
   where ip_hash = p_ip_hash
     and created_at >= now() - make_interval(secs => p_window_seconds);

  if v_count >= p_limit then
    return false;
  end if;

  insert into public.ai_usage (ip_hash)
  values (p_ip_hash);

  return true;
end;
$$;

revoke all on function public.consume_quota(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_quota(text, integer, integer) to service_role;
