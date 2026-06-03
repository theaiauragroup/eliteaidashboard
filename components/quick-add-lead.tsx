"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Command } from "lucide-react";
import { Dialog } from "./dialog";
import { Button } from "./button";
import { Field, inputCls, selectCls } from "./form-field";
import { useToast } from "./toast";
import { createLeadAction } from "@/lib/actions/leads";
import { LEAD_SOURCE_LABELS, LeadSource } from "@/lib/mock-data";

const SOURCES: LeadSource[] = [
  "inbound_sms",
  "inbound_call",
  "website",
  "referral",
  "ad",
  "manual",
  "other",
];

export function QuickAddLead() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [source, setSource] = useState<LeadSource>("manual");
  const [sourceDetail, setSourceDetail] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  // ⌘K / Ctrl+K global shortcut
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const inField =
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      // Plain "n" to open from anywhere except inputs
      if (!inField && !e.metaKey && !e.ctrlKey && !e.altKey && e.key === "n" && !open) {
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function reset() {
    setName("");
    setPhone("");
    setEmail("");
    setCompany("");
    setSource("manual");
    setSourceDetail("");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() && !phone.trim() && !email.trim()) {
      toast.push({ type: "error", title: "Need at least one of name, phone, or email" });
      return;
    }
    startTransition(async () => {
      const r = await createLeadAction({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        company: company.trim(),
        source,
        source_detail: sourceDetail.trim(),
      });
      if (r.error) {
        toast.push({ type: "error", title: "Could not create lead", description: r.error });
        return;
      }
      toast.push({ type: "success", title: "Lead added" });
      reset();
      setOpen(false);
      router.push(`/leads/${r.id}`);
    });
  }

  return (
    <>
      {/* Floating trigger button — visible everywhere */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-accent group fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 rounded-full py-3 pl-4 pr-5 !rounded-full"
        aria-label="Quick add lead"
      >
        <Plus className="h-4 w-4" strokeWidth={2.25} />
        <span className="text-[13px] font-semibold tracking-tight">New lead</span>
        <span className="ml-1 hidden items-center gap-0.5 border-l border-white/25 pl-2 font-mono text-[10px] opacity-80 sm:inline-flex">
          <Command className="h-2.5 w-2.5" />K
        </span>
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="New lead"
        description="Capture an inbound contact. Match by phone/email if they already exist."
        size="md"
        footer={
          <>
            <Button variant="ghost" type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="quick-add-lead-form"
              disabled={isPending}
            >
              {isPending ? "Saving…" : "Create lead"}
            </Button>
          </>
        }
      >
        <form id="quick-add-lead-form" onSubmit={submit} className="space-y-4">
          <Field label="Name">
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Doe"
              className={inputCls}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Phone">
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(555) 123-4567"
                inputMode="tel"
                className={inputCls}
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@acme.com"
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Company">
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Acme Inc."
              className={inputCls}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Source">
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as LeadSource)}
                className={selectCls}
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {LEAD_SOURCE_LABELS[s]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Source detail" hint="Optional — ad name, referrer, etc.">
              <input
                value={sourceDetail}
                onChange={(e) => setSourceDetail(e.target.value)}
                placeholder="FB lead form Q2"
                className={inputCls}
              />
            </Field>
          </div>
        </form>
      </Dialog>
    </>
  );
}
