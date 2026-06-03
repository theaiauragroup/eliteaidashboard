import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ChangePasswordForm } from "./change-password-form";

export default async function ChangePasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen grid place-items-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <div className="eyebrow mb-2">Pipeline OS</div>
          <h1 className="display text-[40px] leading-none text-ink">Set your password</h1>
          <p className="text-[13px] text-ink-mute mt-3">
            You signed in with a one-time password. Choose a new one to finish setting up your account.
          </p>
        </div>
        <ChangePasswordForm />
      </div>
    </div>
  );
}
