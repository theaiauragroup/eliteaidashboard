-- ============================================================================
-- 2026-06-01 — Forced password change on first login + role-gated deletes
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Forced password change
--    Invited users get a one-time temp password and must set their own on
--    first sign-in. Admin password resets re-arm the same flag.
-- ----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists must_change_password boolean not null default false;
alter table public.profiles
  add column if not exists password_changed_at timestamptz;

-- ----------------------------------------------------------------------------
-- 2. Role helper — current signed-in user's role (security definer so RLS
--    policies can read it without recursing through profiles' own RLS).
-- ----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns user_role language sql security definer stable as $$
  select role from public.profiles where id = auth.uid()
$$;

-- ----------------------------------------------------------------------------
-- 3. Role-gated deletes for leads + clients.
--    Members can read/insert/update within their workspace; only owners and
--    admins may DELETE. Permissive policies are OR'd, so we must drop the
--    broad "for all" policy and replace it with split insert/update/delete.
-- ----------------------------------------------------------------------------

-- Leads
drop policy if exists "members write leads" on public.leads;
create policy "members insert leads" on public.leads
  for insert with check (workspace_id = public.current_workspace_id());
create policy "members update leads" on public.leads
  for update using (workspace_id = public.current_workspace_id())
  with check (workspace_id = public.current_workspace_id());
create policy "admins delete leads" on public.leads
  for delete using (
    workspace_id = public.current_workspace_id()
    and public.current_user_role() in ('owner', 'admin')
  );

-- Clients
drop policy if exists "members write clients" on public.clients;
create policy "members insert clients" on public.clients
  for insert with check (workspace_id = public.current_workspace_id());
create policy "members update clients" on public.clients
  for update using (workspace_id = public.current_workspace_id())
  with check (workspace_id = public.current_workspace_id());
create policy "admins delete clients" on public.clients
  for delete using (
    workspace_id = public.current_workspace_id()
    and public.current_user_role() in ('owner', 'admin')
  );
