"use client";

import { useState } from "react";
import { useToast } from "@/components/toast";
import { Button } from "@/components/button";
import { cn } from "@/lib/utils";

type Pref = {
  key: string;
  label: string;
  description: string;
  email: boolean;
  sms: boolean;
  push: boolean;
};

const INITIAL: Pref[] = [
  { key: "new_lead",         label: "New lead arrives",                description: "When the AI agent captures a new lead from any channel.",              email: true,  sms: true,  push: true },
  { key: "agreement_signed", label: "Agreement signed",                description: "A client has signed an agreement and paid the deposit.",                email: true,  sms: true,  push: true },
  { key: "agreement_viewed", label: "Agreement viewed (no sign yet)",  description: "A client opened a sent agreement but hasn't signed.",                  email: true,  sms: false, push: false },
  { key: "agent_degraded",   label: "AI agent goes degraded",          description: "An agent's performance drops or it goes offline.",                      email: true,  sms: true,  push: true },
  { key: "stage_change",     label: "A deal moves stages",             description: "When any teammate moves a deal in the pipeline.",                      email: false, sms: false, push: true },
  { key: "mention",          label: "You're @mentioned in a message",  description: "A teammate tags you in an internal comment.",                          email: true,  sms: false, push: true },
  { key: "weekly_digest",    label: "Weekly performance digest",       description: "Sunday recap of pipeline, closed deals, and team rankings.",            email: true,  sms: false, push: false },
];

export function NotificationsTab() {
  const [prefs, setPrefs] = useState(INITIAL);
  const toast = useToast();

  function toggle(key: string, channel: "email" | "sms" | "push") {
    setPrefs((prev) =>
      prev.map((p) =>
        p.key === key ? { ...p, [channel]: !p[channel] } : p
      )
    );
  }

  function save() {
    toast.push({
      type: "success",
      title: "Notification preferences saved",
    });
  }

  return (
    <div className="space-y-5">
      <div className="card-surface">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-semibold text-ink">Notification channels</h3>
            <p className="text-[12px] text-ink-mute mt-0.5">
              Pick how you want to hear about each thing that happens.
            </p>
          </div>
          <Button variant="primary" onClick={save}>
            Save preferences
          </Button>
        </div>
        <table className="w-full text-[13px]">
          <thead className="bg-bg-elevated text-ink-mute">
            <tr>
              <th className="text-left px-5 py-2.5 font-mono text-[10px] uppercase tracking-wider">Event</th>
              <th className="px-3 py-2.5 font-mono text-[10px] uppercase tracking-wider w-20 text-center">Email</th>
              <th className="px-3 py-2.5 font-mono text-[10px] uppercase tracking-wider w-20 text-center">SMS</th>
              <th className="px-3 py-2.5 font-mono text-[10px] uppercase tracking-wider w-20 text-center">Push</th>
            </tr>
          </thead>
          <tbody>
            {prefs.map((p) => (
              <tr key={p.key} className="border-t border-border">
                <td className="px-5 py-3">
                  <div className="text-ink">{p.label}</div>
                  <div className="text-[11px] text-ink-mute mt-0.5">{p.description}</div>
                </td>
                <td className="px-3 py-3 text-center">
                  <Toggle checked={p.email} onChange={() => toggle(p.key, "email")} />
                </td>
                <td className="px-3 py-3 text-center">
                  <Toggle checked={p.sms} onChange={() => toggle(p.key, "sms")} />
                </td>
                <td className="px-3 py-3 text-center">
                  <Toggle checked={p.push} onChange={() => toggle(p.key, "push")} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={cn(
        "inline-flex items-center h-5 w-9 transition-colors relative",
        checked ? "bg-accent" : "bg-border-strong"
      )}
      role="switch"
      aria-checked={checked}
    >
      <span
        className={cn(
          "h-3.5 w-3.5 bg-white absolute top-1/2 -translate-y-1/2 transition-all",
          checked ? "left-[18px]" : "left-[2px]"
        )}
      />
    </button>
  );
}
