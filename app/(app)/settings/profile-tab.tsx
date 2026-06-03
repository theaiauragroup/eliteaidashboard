"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ROLE_META, User } from "@/lib/mock-data";
import { Button } from "@/components/button";
import { Field, inputCls } from "@/components/form-field";
import { useToast } from "@/components/toast";
import { formatDate } from "@/lib/utils";
import { Phone, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { updateProfileAction } from "@/lib/actions/profile";

export function ProfileTab({ profile }: { profile: User | null }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(profile?.name ?? "");
  const [email, setEmail] = useState(profile?.email ?? "");
  const [submitting, setSubmitting] = useState(false);

  if (!profile) {
    return (
      <div className="border border-dashed border-border bg-surface/40 p-12 text-center text-[12px] text-ink-mute font-mono">
        No profile found for this session.
      </div>
    );
  }

  const meta = ROLE_META[profile.role];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const result = await updateProfileAction({ name: name.trim(), email: email.trim() });
    setSubmitting(false);
    if (result.error) {
      toast.push({ type: "error", title: "Could not save profile", description: result.error });
      return;
    }
    toast.push({ type: "success", title: "Profile saved" });
    router.refresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 card-surface p-6">
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-border">
          <div className="h-16 w-16 rounded-full bg-accent-soft border border-accent/30 grid place-items-center text-[20px] text-accent font-semibold">
            {profile.initials}
          </div>
          <div className="flex-1">
            <h3 className="display text-[24px] leading-none text-ink">{profile.name}</h3>
            <div className="text-[12px] text-ink-mute mt-1">{profile.email}</div>
            <div className="mt-2">
              <span
                className={cn(
                  "inline-flex items-center px-2 py-0.5 border text-[10px] font-mono uppercase tracking-wider",
                  meta.color
                )}
              >
                {meta.label}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full name" required>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Email" required>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </Field>
          <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              type="button"
              onClick={() => {
                setName(profile.name);
                setEmail(profile.email);
              }}
              disabled={submitting}
            >
              Reset
            </Button>
            <Button variant="primary" type="submit" disabled={submitting || !name.trim() || !email.trim()}>
              {submitting ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </div>

      <div className="card-surface p-6">
        <div className="eyebrow mb-3">Account</div>
        <ul className="space-y-3 text-[13px]">
          <li className="flex items-center justify-between">
            <span className="text-ink-mute">Member since</span>
            <span className="text-ink font-mono tabular">{formatDate(profile.joined_at)}</span>
          </li>
          <li className="flex items-center justify-between">
            <span className="text-ink-mute">Last active</span>
            <span className="text-ink font-mono">Now</span>
          </li>
        </ul>

        <div className="eyebrow mt-6 mb-3">Security</div>
        <div className="space-y-2">
          <Link
            href="/change-password"
            className="w-full flex items-center justify-between px-3 py-2.5 card-surface hover:bg-surface text-left transition-colors"
          >
            <span className="flex items-center gap-2 text-[12px] text-ink">
              <Lock className="h-3.5 w-3.5 text-ink-faint" />
              Change password
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-ink-faint">
              →
            </span>
          </Link>
          <button
            disabled
            className="w-full flex items-center justify-between px-3 py-2.5 border border-border bg-bg opacity-60 cursor-not-allowed text-left"
          >
            <span className="flex items-center gap-2 text-[12px] text-ink">
              <Phone className="h-3.5 w-3.5 text-ink-faint" />
              Enable 2FA
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-ink-faint">
              Off
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
