"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Crown, KeyRound, Trash2, AlertOctagon } from "lucide-react";
import { Dialog } from "@/components/dialog";
import { Button } from "@/components/button";
import { Field, inputCls, selectCls } from "@/components/form-field";
import { useToast } from "@/components/toast";
import { ROLES, ROLE_META, Role, User } from "@/lib/mock-data";
import { cn, formatDate } from "@/lib/utils";
import {
  updateTeamMemberAction,
  changeTeamMemberRoleAction,
  resetTeamMemberPasswordAction,
  removeTeamMemberAction,
  transferOwnershipAction,
} from "@/lib/actions/team";

type Status = "active" | "invited" | "suspended";

export function MemberDetailDialog({
  member,
  currentRole,
  open,
  onClose,
  onPasswordReset,
}: {
  member: User | null;
  currentRole: Role;
  open: boolean;
  onClose: () => void;
  onPasswordReset: (creds: { email: string; password: string }) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState("");
  const [initials, setInitials] = useState("");
  const [role, setRole] = useState<Role>("sales");
  const [status, setStatus] = useState<Status>("active");

  useEffect(() => {
    if (!member) return;
    setName(member.name);
    setInitials(member.initials);
    setRole(member.role);
    setStatus(member.invite_status);
  }, [member]);

  if (!member) return null;

  const targetIsOwner = member.role === "owner";
  const iAmOwner = currentRole === "owner";
  const canEditRole = !targetIsOwner;
  const canTransferTo =
    iAmOwner && !targetIsOwner && member.invite_status === "active";
  const canRemove = !targetIsOwner;
  const dirty =
    name.trim() !== member.name ||
    initials.trim().toUpperCase() !== member.initials ||
    status !== member.invite_status ||
    role !== member.role;

  async function saveAll() {
    startTransition(async () => {
      // Save role first (uses dedicated action with its own checks)
      if (role !== member?.role && canEditRole && member) {
        const r = await changeTeamMemberRoleAction(member.id, role);
        if (r.error) {
          toast.push({ type: "error", title: "Role change failed", description: r.error });
          return;
        }
      }

      if (member) {
        const r = await updateTeamMemberAction(member.id, {
          name,
          initials,
          invite_status: status === "invited" ? undefined : status,
        });
        if (r.error) {
          toast.push({ type: "error", title: "Could not save", description: r.error });
          return;
        }
      }

      toast.push({ type: "success", title: "Member updated" });
      router.refresh();
      onClose();
    });
  }

  function handleResetPassword() {
    if (!member) return;
    startTransition(async () => {
      const r = await resetTeamMemberPasswordAction(member.id);
      if (r.error) {
        toast.push({ type: "error", title: "Could not reset password", description: r.error });
        return;
      }
      onPasswordReset({
        email: r.email ?? member.email,
        password: r.temp_password ?? "",
      });
      onClose();
      router.refresh();
    });
  }

  function handleTransfer() {
    if (!member) return;
    if (!confirm(`Transfer workspace ownership to ${member.name}? You will be demoted to Admin.`)) return;
    startTransition(async () => {
      const r = await transferOwnershipAction(member.id);
      if (r.error) {
        toast.push({ type: "error", title: "Transfer failed", description: r.error });
        return;
      }
      toast.push({ type: "success", title: "Ownership transferred", description: `${member.name} is now the workspace owner.` });
      onClose();
      router.refresh();
    });
  }

  function handleRemove() {
    if (!member) return;
    if (!confirm(`Remove ${member.name} from the workspace? They lose access immediately.`)) return;
    startTransition(async () => {
      const r = await removeTeamMemberAction(member.id);
      if (r.error) {
        toast.push({ type: "error", title: "Could not remove", description: r.error });
        return;
      }
      toast.push({ type: "success", title: "Member removed" });
      onClose();
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={member.name || "Team member"}
      description={`${ROLE_META[member.role].label} · ${member.email}`}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={saveAll}
            disabled={!dirty || isPending}
          >
            {isPending ? "Saving…" : "Save changes"}
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {/* Identity */}
        <div className="grid grid-cols-1 sm:grid-cols-[80px_1fr] gap-4 items-start">
          <div className="h-16 w-16 rounded-full bg-accent-soft border border-accent/30 grid place-items-center text-[20px] text-accent font-semibold">
            {initials || "?"}
          </div>
          <div className="space-y-3">
            <Field label="Name" required>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputCls}
                placeholder="Full name"
              />
            </Field>
            <Field label="Initials" hint="Auto-derived from name. Override if you want.">
              <input
                value={initials}
                onChange={(e) => setInitials(e.target.value.toUpperCase().slice(0, 3))}
                className={cn(inputCls, "max-w-[80px] uppercase tracking-wider")}
                placeholder="MX"
                maxLength={3}
              />
            </Field>
          </div>
        </div>

        {/* Email (read-only) */}
        <Field label="Email" hint="Locked. To change, remove and re-invite with the new address.">
          <input value={member.email} readOnly disabled className={cn(inputCls, "opacity-70 cursor-not-allowed")} />
        </Field>

        {/* Role + status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field
            label="Role"
            hint={
              targetIsOwner
                ? "Owner role is transferred, not assigned. Use the Transfer ownership action below."
                : ROLE_META[role].tagline
            }
          >
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              disabled={!canEditRole}
              className={cn(selectCls, !canEditRole && "opacity-70 cursor-not-allowed")}
            >
              {ROLES.filter((r) => r.key !== "owner" || targetIsOwner).map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Status"
            hint={
              status === "suspended"
                ? "Suspended users cannot sign in until reactivated."
                : status === "invited"
                ? "Pending first sign-in."
                : "Active member."
            }
          >
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as Status)}
              className={selectCls}
              disabled={member.invite_status === "invited" || targetIsOwner}
            >
              {member.invite_status === "invited" && (
                <option value="invited">Invited</option>
              )}
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </Field>
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-2 gap-4 text-[12px] font-mono uppercase tracking-wider text-ink-mute pt-2 border-t border-border/60">
          <div>
            <div className="text-[10px] text-ink-faint mb-1">Joined</div>
            <div className="text-ink tabular">{formatDate(member.joined_at)}</div>
          </div>
          <div>
            <div className="text-[10px] text-ink-faint mb-1">Last active</div>
            <div className="text-ink tabular">{formatDate(member.last_active_at)}</div>
          </div>
        </div>

        {/* Danger zone / actions */}
        <div className="border-t border-border pt-5">
          <div className="eyebrow mb-3">Actions</div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon={<KeyRound className="h-3 w-3" />}
              onClick={handleResetPassword}
              disabled={isPending}
            >
              Reset password
            </Button>
            {canTransferTo && (
              <Button
                variant="secondary"
                icon={<Crown className="h-3 w-3" />}
                onClick={handleTransfer}
                disabled={isPending}
                className="text-accent border-accent/40"
              >
                Transfer ownership
              </Button>
            )}
            {canRemove && (
              <Button
                variant="danger"
                icon={<Trash2 className="h-3 w-3" />}
                onClick={handleRemove}
                disabled={isPending}
              >
                Remove from workspace
              </Button>
            )}
            {targetIsOwner && !iAmOwner && (
              <div className="text-[12px] text-ink-mute inline-flex items-center gap-2">
                <AlertOctagon className="h-3.5 w-3.5 text-warn" />
                Only the owner can modify the owner's account.
              </div>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
