-- ============================================================================
-- Elite AI CRM — initial schema
-- Paste this into Supabase → SQL Editor → New query → Run
-- ============================================================================

create extension if not exists "uuid-ossp";

-- Enums
create type public.user_role        as enum ('owner','admin','sales','developer','viewer');
create type public.invite_status    as enum ('active','invited','suspended');
create type public.client_stage     as enum ('new','qualified','demo_booked','agreement_sent','signed','in_development','active','lost');
create type public.activity_type    as enum ('note','call','email','meeting','stage_change');
create type public.billing_cycle    as enum ('one_time','monthly','yearly');
create type public.agreement_status as enum ('draft','sent','signed','declined','expired');
create type public.event_type       as enum ('call','demo','email','internal');
create type public.invoice_status   as enum ('draft','sent','paid','overdue','void');
create type public.agent_status     as enum ('online','offline','degraded');

-- Workspaces
create table public.workspaces (
  id         uuid primary key default uuid_generate_v4(),
  name       text not null,
  slug       text unique not null,
  created_at timestamptz not null default now()
);

-- Profiles (extends auth.users)
create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  workspace_id    uuid not null references public.workspaces(id) on delete cascade,
  name            text not null,
  email           text not null,
  initials        text,
  role            user_role not null default 'viewer',
  invite_status   invite_status not null default 'active',
  joined_at       timestamptz not null default now(),
  last_active_at  timestamptz not null default now()
);
create index profiles_workspace_idx on public.profiles(workspace_id);

-- Clients (Deals)
create table public.clients (
  id                uuid primary key default uuid_generate_v4(),
  workspace_id      uuid not null references public.workspaces(id) on delete cascade,
  company           text not null,
  contact_name      text not null,
  email             text not null,
  phone             text,
  address_street    text,
  address_city      text,
  address_state     text,
  address_zip       text,
  stage             client_stage not null default 'new',
  value             numeric not null default 0,
  build_fee         numeric not null default 0,
  mrr               numeric not null default 0,
  source            text,
  owner_id          uuid references public.profiles(id) on delete set null,
  created_at        timestamptz not null default now(),
  stage_entered_at  timestamptz not null default now(),
  activation_date   timestamptz,
  notes             text
);
create index clients_workspace_idx on public.clients(workspace_id);
create index clients_owner_idx     on public.clients(owner_id);
create index clients_stage_idx     on public.clients(stage);

-- Activities
create table public.activities (
  id            uuid primary key default uuid_generate_v4(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  client_id     uuid not null references public.clients(id) on delete cascade,
  type          activity_type not null default 'note',
  body          text not null,
  author_id     uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now()
);
create index activities_client_idx    on public.activities(client_id);
create index activities_workspace_idx on public.activities(workspace_id);

-- Services
create table public.services (
  id            uuid primary key default uuid_generate_v4(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  name          text not null,
  description   text,
  price         numeric not null default 0,
  billing       billing_cycle not null default 'monthly',
  category      text,
  created_at    timestamptz not null default now()
);
create index services_workspace_idx on public.services(workspace_id);

-- Agreements
create table public.agreements (
  id                uuid primary key default uuid_generate_v4(),
  workspace_id      uuid not null references public.workspaces(id) on delete cascade,
  client_id         uuid not null references public.clients(id) on delete cascade,
  number            text not null,
  status            agreement_status not null default 'draft',
  build_fee         numeric not null default 0,
  monthly_retainer  numeric not null default 0,
  created_at        timestamptz not null default now(),
  sent_at           timestamptz,
  signed_at         timestamptz,
  declined_at       timestamptz,
  expires_at        timestamptz
);
create index agreements_workspace_idx on public.agreements(workspace_id);
create index agreements_client_idx    on public.agreements(client_id);

create table public.agreement_line_items (
  id            uuid primary key default uuid_generate_v4(),
  agreement_id  uuid not null references public.agreements(id) on delete cascade,
  service_id    uuid references public.services(id) on delete set null,
  name          text not null,
  price         numeric not null default 0,
  billing       billing_cycle not null default 'monthly',
  qty           integer not null default 1
);
create index agreement_line_items_agreement_idx on public.agreement_line_items(agreement_id);

-- Calendar events
create table public.calendar_events (
  id                uuid primary key default uuid_generate_v4(),
  workspace_id      uuid not null references public.workspaces(id) on delete cascade,
  client_id         uuid references public.clients(id) on delete set null,
  owner_id          uuid references public.profiles(id) on delete set null,
  type              event_type not null default 'call',
  title             text not null,
  start_at          timestamptz not null,
  duration_minutes  integer not null default 30,
  created_at        timestamptz not null default now()
);
create index calendar_events_workspace_idx on public.calendar_events(workspace_id);
create index calendar_events_start_idx     on public.calendar_events(start_at);

-- Internal messages per client thread
create table public.messages (
  id            uuid primary key default uuid_generate_v4(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  client_id     uuid not null references public.clients(id) on delete cascade,
  author_id     uuid references public.profiles(id) on delete set null,
  body          text not null,
  created_at    timestamptz not null default now()
);
create index messages_client_idx on public.messages(client_id);

-- Invoices
create table public.invoices (
  id            uuid primary key default uuid_generate_v4(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  client_id     uuid not null references public.clients(id) on delete cascade,
  agreement_id  uuid references public.agreements(id) on delete set null,
  number        text not null,
  label         text not null,
  amount        numeric not null default 0,
  status        invoice_status not null default 'draft',
  billed_at     timestamptz not null default now(),
  paid_at       timestamptz
);
create index invoices_workspace_idx on public.invoices(workspace_id);
create index invoices_client_idx    on public.invoices(client_id);

-- AI Agents runtime
create table public.ai_agents (
  id                         uuid primary key default uuid_generate_v4(),
  workspace_id               uuid not null references public.workspaces(id) on delete cascade,
  client_id                  uuid not null references public.clients(id) on delete cascade,
  service_id                 uuid references public.services(id) on delete set null,
  name                       text not null,
  category                   text,
  status                     agent_status not null default 'offline',
  calls_today                integer not null default 0,
  messages_today             integer not null default 0,
  leads_captured_today       integer not null default 0,
  appointments_booked_today  integer not null default 0,
  last_event                 text,
  last_event_at              timestamptz,
  created_at                 timestamptz not null default now()
);
create index ai_agents_workspace_idx on public.ai_agents(workspace_id);
create index ai_agents_client_idx    on public.ai_agents(client_id);

-- ============================================================================
-- Helper function: current user's workspace
-- ============================================================================
create or replace function public.current_workspace_id()
returns uuid language sql security definer stable as $$
  select workspace_id from public.profiles where id = auth.uid()
$$;

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.workspaces            enable row level security;
alter table public.profiles              enable row level security;
alter table public.clients               enable row level security;
alter table public.activities            enable row level security;
alter table public.services              enable row level security;
alter table public.agreements            enable row level security;
alter table public.agreement_line_items  enable row level security;
alter table public.calendar_events       enable row level security;
alter table public.messages              enable row level security;
alter table public.invoices              enable row level security;
alter table public.ai_agents             enable row level security;

create policy "members read workspace"      on public.workspaces            for select using (id = public.current_workspace_id());
create policy "members read profiles"       on public.profiles              for select using (workspace_id = public.current_workspace_id());
create policy "members read clients"        on public.clients               for select using (workspace_id = public.current_workspace_id());
create policy "members write clients"       on public.clients               for all    using (workspace_id = public.current_workspace_id()) with check (workspace_id = public.current_workspace_id());
create policy "members read activities"     on public.activities            for select using (workspace_id = public.current_workspace_id());
create policy "members write activities"    on public.activities            for all    using (workspace_id = public.current_workspace_id()) with check (workspace_id = public.current_workspace_id());
create policy "members read services"       on public.services              for select using (workspace_id = public.current_workspace_id());
create policy "members write services"      on public.services              for all    using (workspace_id = public.current_workspace_id()) with check (workspace_id = public.current_workspace_id());
create policy "members read agreements"     on public.agreements            for select using (workspace_id = public.current_workspace_id());
create policy "members write agreements"    on public.agreements            for all    using (workspace_id = public.current_workspace_id()) with check (workspace_id = public.current_workspace_id());
create policy "members read line items"     on public.agreement_line_items  for select using (exists (select 1 from public.agreements where id = agreement_id and workspace_id = public.current_workspace_id()));
create policy "members write line items"    on public.agreement_line_items  for all    using (exists (select 1 from public.agreements where id = agreement_id and workspace_id = public.current_workspace_id()));
create policy "members read events"         on public.calendar_events       for select using (workspace_id = public.current_workspace_id());
create policy "members write events"        on public.calendar_events       for all    using (workspace_id = public.current_workspace_id()) with check (workspace_id = public.current_workspace_id());
create policy "members read messages"       on public.messages              for select using (workspace_id = public.current_workspace_id());
create policy "members write messages"      on public.messages              for all    using (workspace_id = public.current_workspace_id()) with check (workspace_id = public.current_workspace_id());
create policy "members read invoices"       on public.invoices              for select using (workspace_id = public.current_workspace_id());
create policy "members write invoices"      on public.invoices              for all    using (workspace_id = public.current_workspace_id()) with check (workspace_id = public.current_workspace_id());
create policy "members read agents"         on public.ai_agents             for select using (workspace_id = public.current_workspace_id());
create policy "members write agents"        on public.ai_agents             for all    using (workspace_id = public.current_workspace_id()) with check (workspace_id = public.current_workspace_id());
