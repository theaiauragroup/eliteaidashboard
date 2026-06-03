"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/button";
import { Field, inputCls } from "@/components/form-field";
import { login } from "./actions";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/dashboard";
  const message = params.get("message");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const result = await login({ email, password });
    if (result?.error) {
      setError(result.error);
      setSubmitting(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-4 border border-border bg-surface p-6">
      {message && (
        <div className="text-[12px] text-good border border-good/40 bg-good/10 px-3 py-2">
          {message}
        </div>
      )}
      <Field label="Email" required>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputCls}
          autoFocus
        />
      </Field>
      <Field label="Password" required>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${inputCls} pr-10`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-muted hover:text-text"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </Field>
      {error && (
        <div className="text-[12px] text-bad border border-bad/40 bg-bad/10 px-3 py-2">
          {error}
        </div>
      )}
      <Button
        type="submit"
        variant="primary"
        disabled={!email || !password || submitting}
        className="w-full justify-center"
      >
        {submitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
