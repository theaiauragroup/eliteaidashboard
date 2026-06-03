"use client";

import { useToast } from "@/components/toast";
import { Button } from "@/components/button";
import { CreditCard, Check } from "lucide-react";

const PLANS = [
  {
    key: "starter",
    name: "Starter",
    price: 49,
    seats: 3,
    features: ["Up to 100 clients", "Basic AI agents", "Email support"],
    current: false,
  },
  {
    key: "growth",
    name: "Growth",
    price: 149,
    seats: 10,
    features: [
      "Unlimited clients",
      "Voice + SMS + Web agents",
      "Team leaderboard",
      "Priority support",
    ],
    current: true,
  },
  {
    key: "scale",
    name: "Scale",
    price: 399,
    seats: 50,
    features: [
      "Everything in Growth",
      "Custom integrations",
      "Dedicated success manager",
      "SSO + advanced permissions",
    ],
    current: false,
  },
];

export function BillingTab() {
  const toast = useToast();

  return (
    <div className="space-y-6">
      <div className="card-surface p-6">
        <div className="flex items-start justify-between mb-5">
          <div>
            <div className="eyebrow mb-1.5">Current plan</div>
            <h3 className="display text-[28px] leading-none text-ink">Growth</h3>
            <div className="text-[12px] text-ink-mute mt-2">
              $149/month · billed annually · next invoice June 1
            </div>
          </div>
          <Button variant="secondary" onClick={() => toast.push({ type: "info", title: "Plan management opens once Stripe is wired" })}>
            Change plan
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-5 border-t border-border">
          <div>
            <div className="eyebrow mb-1">Seats used</div>
            <div className="display tabular text-[24px] text-ink">5 / 10</div>
          </div>
          <div>
            <div className="eyebrow mb-1">Storage</div>
            <div className="display tabular text-[24px] text-ink">2.1 GB</div>
          </div>
          <div>
            <div className="eyebrow mb-1">AI minutes</div>
            <div className="display tabular text-[24px] text-ink">8,420</div>
          </div>
        </div>
      </div>

      <div className="card-surface p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-[14px] font-semibold text-ink">Payment method</h3>
            <p className="text-[12px] text-ink-mute mt-0.5">
              Card on file used for monthly subscription and overages.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => toast.push({ type: "info", title: "Card update opens once Stripe is wired" })}>
            Update card
          </Button>
        </div>
        <div className="flex items-center gap-3 border border-border bg-bg p-3">
          <div className="h-8 w-12 card-surface grid place-items-center">
            <CreditCard className="h-4 w-4 text-ink-mute" />
          </div>
          <div>
            <div className="text-[13px] text-ink font-mono">•••• •••• •••• 4242</div>
            <div className="text-[11px] text-ink-mute font-mono">Visa · expires 09/28</div>
          </div>
        </div>
      </div>

      <div>
        <div className="eyebrow mb-3">Available plans</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PLANS.map((p) => (
            <div
              key={p.key}
              className={`border bg-surface p-5 ${
                p.current ? "border-accent" : "border-border"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-[15px] font-semibold text-ink">{p.name}</h4>
                {p.current && (
                  <span className="px-2 py-0.5 border border-accent/40 bg-accent-soft text-accent text-[10px] font-mono uppercase tracking-wider">
                    Current
                  </span>
                )}
              </div>
              <div className="display text-[32px] text-ink tabular leading-none">
                ${p.price}
                <span className="text-[12px] text-ink-mute font-sans font-normal ml-1">
                  /mo
                </span>
              </div>
              <div className="mt-2 text-[11px] text-ink-mute font-mono">
                Up to {p.seats} seats
              </div>
              <ul className="mt-4 space-y-2">
                {p.features.map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2 text-[12px] text-ink-dim"
                  >
                    <Check className="h-3 w-3 text-good mt-0.5 shrink-0" strokeWidth={2.5} />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
