-- ============================================================================
-- Lead-tracking system — adds leads pool separate from clients (deals)
--
-- Why: every inbound SMS/call (via OpenPhone webhook) becomes a lead row,
-- most never convert. Keeping them out of the clients table keeps the sales
-- pipeline clean. When a lead is qualified, it gets converted to a client.
--
-- Paste into Supabase → SQL Editor → New query → Run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
create type public.lead_stage as enum (
  'new',
  'contacted',
  'qualified',
  'proposal',
  'negotiation',
  'won',
  'lost'
);

create type public.lead_source as enum (
  'inbound_sms',
  'inbound_call',
  'website',
  'referral',
  'ad',
  'manual',
  'other'
);

create type public.activity_direction as enum (
  'inbound',
  'outbound',
  'internal'
);

-- New activity types for phone-channel events
alter type public.activity_type add value if not exists 'sms';
alter type public.activity_type add value if not exists 'voicemail';

-- ----------------------------------------------------------------------------
-- Leads
-- ----------------------------------------------------------------------------
create table public.leads (
  id                   uuid primary key default uuid_generate_v4(),
  workspace_id         uuid not null references public.workspaces(id) on delete cascade,
  name                 text,
  phone                text,
  email                text,
  company              text,
  stage                lead_stage not null default 'new',
  source               lead_source not null default 'manual',
  source_detail        text,
  owner_id             uuid references public.profiles(id) on delete set null,
  objections           text[] not null default '{}',
  lost_reason          text,
  ai_summary           text,
  ai_summary_at        timestamptz,
  created_at           timestamptz not null default now(),
  stage_entered_at     timestamptz not null default now(),
  last_activity_at     timestamptz not null default now(),
  converted_client_id  uuid references public.clients(id) on delete set null,
  notes                text
);
create index leads_workspace_idx       on public.leads(workspace_id);
create index leads_stage_idx           on public.leads(stage);
create index leads_phone_idx           on public.leads(phone);
create index leads_owner_idx           on public.leads(owner_id);
create index leads_last_activity_idx   on public.leads(last_activity_at desc);

-- ----------------------------------------------------------------------------
-- Activities — extend to support leads in addition to clients
-- ----------------------------------------------------------------------------
alter table public.activities alter column client_id drop not null;
alter table public.activities add column lead_id      uuid references public.leads(id) on delete cascade;
alter table public.activities add column direction    activity_direction not null default 'internal';
alter table public.activities add column external_id  text;
alter table public.activities add column metadata     jsonb not null default '{}'::jsonb;

-- Exactly one target: a client or a lead, never both, never neither.
alter table public.activities add constraint activities_target_check
  check ((client_id is null) <> (lead_id is null));

-- External-id uniqueness per workspace prevents OpenPhone webhook double-writes
create unique index activities_external_unique
  on public.activities(workspace_id, external_id)
  where external_id is not null;

create index activities_lead_idx on public.activities(lead_id);

-- ----------------------------------------------------------------------------
-- Triggers — keep lead.last_activity_at fresh
-- ----------------------------------------------------------------------------
create or replace function public.touch_lead_last_activity()
returns trigger language plpgsql as $$
begin
  if new.lead_id is not null then
    update public.leads
       set last_activity_at = new.created_at
     where id = new.lead_id;
  end if;
  return new;
end;
$$;

create trigger activities_touch_lead
  after insert on public.activities
  for each row execute function public.touch_lead_last_activity();

-- Keep stage_entered_at fresh when stage changes
create or replace function public.touch_lead_stage()
returns trigger language plpgsql as $$
begin
  if new.stage is distinct from old.stage then
    new.stage_entered_at := now();
  end if;
  return new;
end;
$$;

create trigger leads_touch_stage
  before update on public.leads
  for each row execute function public.touch_lead_stage();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table public.leads enable row level security;

create policy "members read leads"  on public.leads for select using (workspace_id = public.current_workspace_id());
create policy "members write leads" on public.leads for all    using (workspace_id = public.current_workspace_id()) with check (workspace_id = public.current_workspace_id());
