import { PageHeader } from "@/components/page-header";
import { getCurrentProfile, getTeamMembers } from "@/lib/data/profile";
import { SettingsTabs } from "./settings-tabs";

export default async function SettingsPage() {
  const [profile, team] = await Promise.all([getCurrentProfile(), getTeamMembers()]);

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        subtitle="Profile, team, notifications, integrations, billing."
      />
      <SettingsTabs profile={profile} team={team} />
    </div>
  );
}
