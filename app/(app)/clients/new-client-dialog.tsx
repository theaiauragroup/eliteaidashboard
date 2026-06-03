"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/dialog";
import { Button } from "@/components/button";
import { Field, inputCls, selectCls } from "@/components/form-field";
import { useToast } from "@/components/toast";
import { STAGES, Stage } from "@/lib/mock-data";
import { Plus } from "lucide-react";
import { createClientAction } from "@/lib/actions/clients";

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY",
];

const SOURCES = ["Inbound", "Outbound", "Referral", "LinkedIn", "Cold Email", "Partner"];

type TeamMember = { id: string; name: string };

export function NewClientButton({ team }: { team: TeamMember[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="primary"
        icon={<Plus className="h-3 w-3" />}
        onClick={() => setOpen(true)}
      >
        New client
      </Button>
      <NewClientDialog open={open} onClose={() => setOpen(false)} team={team} />
    </>
  );
}

function NewClientDialog({
  open,
  onClose,
  team,
}: {
  open: boolean;
  onClose: () => void;
  team: TeamMember[];
}) {
  const toast = useToast();
  const router = useRouter();
  const [company, setCompany] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("IN");
  const [zip, setZip] = useState("");
  const [stage, setStage] = useState<Stage>("new");
  const [ownerId, setOwnerId] = useState(team[0]?.id ?? "");
  const [source, setSource] = useState(SOURCES[0]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setCompany("");
    setContactName("");
    setEmail("");
    setPhone("");
    setStreet("");
    setCity("");
    setState("IN");
    setZip("");
    setStage("new");
    setOwnerId(team[0]?.id ?? "");
    setSource(SOURCES[0]);
    setNotes("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!company.trim() || !contactName.trim() || !email.trim()) return;
    setSubmitting(true);
    const result = await createClientAction({
      company: company.trim(),
      contact_name: contactName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      address_street: street.trim() || undefined,
      address_city: city.trim() || undefined,
      address_state: state || undefined,
      address_zip: zip.trim() || undefined,
      stage,
      owner_id: ownerId || null,
      source: source || undefined,
      notes: notes.trim() || undefined,
    });
    setSubmitting(false);
    if (result.error) {
      toast.push({ type: "error", title: "Could not save client", description: result.error });
      return;
    }
    toast.push({ type: "success", title: `${company} added as a client` });
    reset();
    onClose();
    router.refresh();
  }

  const valid = company.trim() && contactName.trim() && email.trim();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New client"
      description="Add a company to your CRM. You can flesh out the details later."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={(e) => submit(e as unknown as React.FormEvent)}
            disabled={!valid || submitting}
          >
            {submitting ? "Saving…" : "Add client"}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Company" required className="sm:col-span-2">
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Apex Plumbing Co."
              className={inputCls}
              autoFocus
            />
          </Field>
          <Field label="Primary contact" required>
            <input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Bill Garner"
              className={inputCls}
            />
          </Field>
          <Field label="Email" required>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="bill@apexplumbing.com"
              className={inputCls}
            />
          </Field>
          <Field label="Phone">
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(555) 123-4567"
              className={inputCls}
            />
          </Field>
          <Field label="Stage">
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as Stage)}
              className={selectCls}
            >
              {STAGES.filter((s) => s.key !== "lost").map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="pt-2 mt-2 border-t border-border">
          <div className="eyebrow mb-3">Billing address</div>
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
            <Field label="Street" className="sm:col-span-6">
              <input
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="812 Sycamore Ave"
                className={inputCls}
              />
            </Field>
            <Field label="City" className="sm:col-span-3">
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Indianapolis"
                className={inputCls}
              />
            </Field>
            <Field label="State" className="sm:col-span-2">
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className={selectCls}
              >
                {US_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="ZIP" className="sm:col-span-1">
              <input
                value={zip}
                onChange={(e) => setZip(e.target.value)}
                placeholder="46201"
                className={inputCls}
              />
            </Field>
          </div>
        </div>

        <div className="pt-2 mt-2 border-t border-border">
          <div className="eyebrow mb-3">Sales context</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Owner">
              <select
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className={selectCls}
              >
                {team.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Source">
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className={selectCls}
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="What we know so far…"
                className={inputCls + " resize-none"}
              />
            </Field>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
