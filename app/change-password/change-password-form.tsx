"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/button";
import { Field, inputCls } from "@/components/form-field";
import { changeOwnPasswordAction } from "@/lib/actions/account";

export function ChangePasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const tooShort = password.length > 0 && password.length < 8;
  const mismatch = confirm.length > 0 && confirm !== password;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await changeOwnPasswordAction(password);
    if (result?.error) {
      setError(result.error);
      setSubmitting(false);
      return;
    }
    // Action signs the user out — redirect to login with a success message
    router.push("/login?message=Password+set+successfully.+Please+sign+in.");
  }

  return (
    <form onSubmit={submit} className="space-y-4 border border-border bg-surface p-6">
      <Field label="New password" required>
        <div className="relative">
          <input
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${inputCls} pr-10`}
            autoFocus
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-muted hover:text-text"
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </Field>
      <Field label="Confirm new password" required>
        <input
          type={show ? "text" : "password"}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={inputCls}
        />
      </Field>
      {tooShort && (
        <p className="text-[12px] text-ink-faint">At least 8 characters.</p>
      )}
      {mismatch && (
        <p className="text-[12px] text-ink-faint">Passwords don&apos;t match yet.</p>
      )}
      {error && (
        <div className="text-[12px] text-bad border border-bad/40 bg-bad/10 px-3 py-2">
          {error}
        </div>
      )}
      <Button
        type="submit"
        variant="primary"
        disabled={password.length < 8 || password !== confirm || submitting}
        className="w-full justify-center"
      >
        {submitting ? "Saving…" : "Set password & continue"}
      </Button>
    </form>
  );
}
