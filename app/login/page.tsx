import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="min-h-screen grid place-items-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <div className="eyebrow mb-2">Pipeline OS</div>
          <h1 className="display text-[40px] leading-none text-ink">Elite AI</h1>
          <p className="text-[13px] text-ink-mute mt-3">
            Sign in to your workspace.
          </p>
        </div>
        <Suspense fallback={<div className="text-[13px] text-ink-mute text-center">Loading…</div>}>
          <LoginForm />
        </Suspense>
        <p className="text-center mt-6 text-[12px] text-ink-faint">
          Need access? Ask your workspace owner to add you.
        </p>
      </div>
    </div>
  );
}
