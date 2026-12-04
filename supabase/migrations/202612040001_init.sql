create table if not exists public.overpass_cache (
  key text primary key,
  payload jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_overpass_cache_expires_at
  on public.overpass_cache (expires_at);

create table if not exists public.reports (
  id text primary key,
  lat double precision not null,
  lng double precision not null,
  radius_km double precision not null,
  address text,
  scores jsonb not null,
  business_plan jsonb,
  ai_advice jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.manual_competitors (
  id uuid primary key default gen_random_uuid(),
  report_id text not null references public.reports(id) on delete cascade,
  category text not null,
  lat double precision not null,
  lng double precision not null,
  name text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_manual_competitors_report_id
  on public.manual_competitors (report_id);

create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_usage_ip_hash_created_at
  on public.ai_usage (ip_hash, created_at desc);

alter table public.overpass_cache enable row level security;
alter table public.reports enable row level security;
alter table public.manual_competitors enable row level security;
alter table public.ai_usage enable row level security;
