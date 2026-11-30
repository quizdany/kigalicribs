-- TuraKGL marketing agents: every draft an agent writes waits here for a person to approve.
-- Run once in the Supabase SQL editor.
--
-- Only the server (service role key) reads and writes this table. The admin API checks
-- users.role = 'admin' before touching a row, so RLS is enabled with no policies.

create table if not exists public.marketing_drafts (
  id uuid primary key default gen_random_uuid(),
  agent text not null check (agent in ('listing_promoter', 'growth_analyst')),
  property_id uuid references public.properties(id) on delete cascade,
  content jsonb not null,
  -- The numbers the Growth Analyst was given, kept so its claims can be checked.
  metrics jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'posted')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists marketing_drafts_status_idx on public.marketing_drafts (status, created_at desc);
create index if not exists marketing_drafts_property_idx on public.marketing_drafts (property_id);

alter table public.marketing_drafts enable row level security;
