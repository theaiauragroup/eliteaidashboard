import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { AppShell } from "@/components/app-shell";
import { ToastProvider } from "@/components/toast";
import { QuickAddLead } from "@/components/quick-add-lead";
import { mustChangePassword } from "@/lib/data/profile";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (await mustChangePassword()) redirect("/change-password");

  return (
    <ToastProvider>
      <AppShell panel={<Sidebar />}>{children}</AppShell>
      <QuickAddLead />
    </ToastProvider>
  );
}
