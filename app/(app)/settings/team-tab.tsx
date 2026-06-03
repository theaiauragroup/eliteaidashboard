"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ROLES,
  ROLE_META,
  ROLE_PERMISSIONS,
  PERMISSIONS,
  Role,
  User,
} from "@/lib/mock-data";
import { Dialog } from "@/components/dialog";
import { Button } from "@/components/button";
import { Field, inputCls, selectCls } from "@/components/form-field";
import { useToast } from "@/components/toast";
import { formatDate, daysAgo } from "@/lib/utils";
import { UserPlus, Check, ChevronRight, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  inviteTeamMemberAction,
} from "@/lib/actions/team";
import { MemberDetailDialog } from "./member-detail-dialog";

const STATUS_LABEL = {
  active: { label: "Active", color: "text-good" },
  invited: { label: "Invited", color: "text-warn" },
  suspended: { label: "Suspended", color: "text-bad" },
} as const;

export function TeamTab({
  initialTeam,
  currentRole,
}: {
  initialTeam: User[];
  currentRole: Role;
}) {
  const [showInvite, setShowInvite] = useState(false);
  const [activeMember, setActiveMember] = useState<User | null>(null);
  const [pendingPassword, setPendingPassword] = useState<{
    email: string;
    password: string;
  } | null>(null);
  const router = useRouter();
  const toast = useToast();
  const canManage = currentRole === "owner" || currentRole === "admin";

  async function handleInvite(data: { name: string; email: string; role: Role }) {
    const result = await inviteTeamMemberAction(data);
    if (result.error) {
      toast.push({ type: "error", title: "Invite failed", description: result.error });
      return;
    }
    setShowInvite(false);
    setPendingPassword({ email: data.email, password: result.temp_password ?? "" });
    router.refresh();
  }


  const grouped = PERMISSIONS.reduce<Record<string, typeof PERMISSIONS>>(
    (acc, p) => {
      acc[p.group] = acc[p.group] || [];
      acc[p.group].push(p);
      return acc;
    },
    {}
  );

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <div className="eyebrow mb-1.5">Members</div>
          <h2 className="text-[16px] font-semibold text-ink">
            {initialTeam.length} {initialTeam.length === 1 ? "person" : "people"} in this workspace
          </h2>
        </div>
        {canManage && (
          <Button
            variant="primary"
            icon={<UserPlus className="h-3 w-3" />}
            onClick={() => setShowInvite(true)}
          >
            Invite team member
          </Button>
        )}
      </div>

      <div className="card-surface overflow-visible">
        <table className="w-full text-[13px]">
          <thead className="bg-bg-elevated text-ink-mute">
            <tr>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Person</th>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Role</th>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Status</th>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Joined</th>
              <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider">Last active</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {initialTeam.map((u) => {
              const roleMeta = ROLE_META[u.role];
              const statusMeta = STATUS_LABEL[u.invite_status];
              const targetIsOwner = u.role === "owner";
              const iAmOwner = currentRole === "owner";
              const rowClickable = canManage && (!targetIsOwner || iAmOwner);
              return (
                <tr
                  key={u.id}
                  onClick={() => rowClickable && setActiveMember(u)}
                  className={cn(
                    "border-t border-border relative group",
                    rowClickable ? "cursor-pointer hover:bg-surface-hover" : "hover:bg-surface-hover/40"
                  )}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-accent-soft border border-accent/30 grid place-items-center text-[11px] text-accent font-semibold shrink-0">
                        {u.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-ink truncate">{u.name}</div>
                        <div className="text-[11px] text-ink-mute truncate">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.5 border text-[10px] font-mono uppercase tracking-wider",
                        roleMeta.color
                      )}
                    >
                      {roleMeta.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("text-[12px] font-mono uppercase tracking-wider", statusMeta.color)}>
                      {statusMeta.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-mute text-[12px] font-mono tabular">
                    {formatDate(u.joined_at)}
                  </td>
                  <td className="px-4 py-3 text-ink-mute text-[12px] font-mono">
                    {daysAgo(u.last_active_at) === 0 ? "Today" : `${daysAgo(u.last_active_at)}d ago`}
                  </td>
                  <td className="px-2 py-3 text-right">
                    {rowClickable && (
                      <ChevronRight className="h-3.5 w-3.5 text-ink-faint group-hover:text-ink inline-block transition-colors" />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <Shield className="h-3.5 w-3.5 text-ink-faint" />
          <div className="eyebrow">Permission matrix</div>
        </div>
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead className="bg-bg-elevated">
              <tr>
                <th className="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-wider text-ink-mute">
                  Capability
                </th>
                {ROLES.map((r) => (
                  <th
                    key={r.key}
                    className="px-3 py-3 text-center font-mono text-[10px] uppercase tracking-wider text-ink-mute min-w-[88px]"
                  >
                    {r.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(grouped).map(([group, perms]) => (
                <React.Fragment key={group}>
                  <tr className="bg-bg-elevated/50">
                    <td colSpan={ROLES.length + 1} className="px-4 py-1.5 text-[10px] font-mono uppercase tracking-wider text-ink-faint">
                      {group}
                    </td>
                  </tr>
                  {perms.map((p) => (
                    <tr key={p.key} className="border-t border-border">
                      <td className="px-4 py-2.5 text-ink-dim">{p.label}</td>
                      {ROLES.map((r) => {
                        const allowed = ROLE_PERMISSIONS[r.key].includes(p.key);
                        return (
                          <td key={r.key} className="px-3 py-2.5 text-center">
                            {allowed ? (
                              <Check className="h-3.5 w-3.5 text-good inline" strokeWidth={2.5} />
                            ) : (
                              <span className="text-ink-faint">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <InviteDialog
        open={showInvite}
        onClose={() => setShowInvite(false)}
        onSubmit={handleInvite}
      />

      <MemberDetailDialog
        member={activeMember}
        currentRole={currentRole}
        open={!!activeMember}
        onClose={() => setActiveMember(null)}
        onPasswordReset={(creds) => setPendingPassword(creds)}
      />

      <Dialog
        open={!!pendingPassword}
        onClose={() => setPendingPassword(null)}
        title="One-time password"
        description={`Share these credentials with ${pendingPassword?.email}. They can change the password after their next sign-in.`}
        size="md"
        footer={
          <Button variant="primary" onClick={() => setPendingPassword(null)}>
            Done
          </Button>
        }
      >
        <div className="space-y-3">
          <div>
            <div className="eyebrow mb-1">Email</div>
            <div className="font-mono text-[13px] text-ink rounded-lg bg-bg-elevated border border-border px-3 py-2 select-all">
              {pendingPassword?.email}
            </div>
          </div>
          <div>
            <div className="eyebrow mb-1">Temporary password</div>
            <div className="font-mono text-[13px] text-ink rounded-lg bg-bg-elevated border border-border px-3 py-2 select-all">
              {pendingPassword?.password}
            </div>
          </div>
          <div className="text-[11px] text-ink-mute font-mono">
            This password is shown once. Copy it now.
          </div>
        </div>
      </Dialog>
    </div>
  );
}

function InviteDialog({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; email: string; role: Role }) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("sales");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSubmitting(true);
    await onSubmit({ name: name.trim(), email: email.trim(), role });
    setSubmitting(false);
    setName("");
    setEmail("");
    setRole("sales");
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Invite team member"
      description="Creates the account immediately. You'll get a one-time password to share with them."
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={(e) => submit(e as unknown as React.FormEvent)}
            disabled={!name.trim() || !email.trim() || submitting}
          >
            {submitting ? "Creating…" : "Create account"}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" required>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Vega"
            className={inputCls}
            autoFocus
          />
        </Field>
        <Field label="Work email" required>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@elite-ai-pros.com"
            className={inputCls}
          />
        </Field>
        <Field label="Role" hint={ROLE_META[role].tagline}>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            className={selectCls}
          >
            {ROLES.filter((r) => r.key !== "owner").map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </Field>
      </form>
    </Dialog>
  );
}
