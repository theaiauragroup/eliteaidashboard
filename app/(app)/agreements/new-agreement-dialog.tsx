"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/dialog";
import { Button } from "@/components/button";
import { Field, inputCls, selectCls } from "@/components/form-field";
import { useToast } from "@/components/toast";
import { Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { createAgreementAction, type AgreementLineItemInput } from "@/lib/actions/agreements";

type ClientOption = { id: string; company: string };
type ServiceOption = {
  id: string;
  name: string;
  price: number;
  billing: "one_time" | "monthly" | "yearly";
};

type DraftLineItem = AgreementLineItemInput & { key: string };

const newItem = (): DraftLineItem => ({
  key: crypto.randomUUID(),
  service_id: null,
  name: "",
  price: 0,
  billing: "monthly",
  qty: 1,
});

export function NewAgreementButton({
  clients,
  services,
}: {
  clients: ClientOption[];
  services: ServiceOption[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="primary"
        icon={<Plus className="h-3 w-3" />}
        onClick={() => setOpen(true)}
      >
        New agreement
      </Button>
      <NewAgreementDialog
        open={open}
        onClose={() => setOpen(false)}
        clients={clients}
        services={services}
      />
    </>
  );
}

function NewAgreementDialog({
  open,
  onClose,
  clients,
  services,
}: {
  open: boolean;
  onClose: () => void;
  clients: ClientOption[];
  services: ServiceOption[];
}) {
  const toast = useToast();
  const router = useRouter();

  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [buildFee, setBuildFee] = useState(0);
  const [items, setItems] = useState<DraftLineItem[]>([newItem()]);
  const [pickerService, setPickerService] = useState("");
  const [submitting, setSubmitting] = useState<"" | "draft" | "send">("");

  function reset() {
    setClientId(clients[0]?.id ?? "");
    setBuildFee(0);
    setItems([newItem()]);
    setPickerService("");
  }

  function addBlank() {
    setItems((cur) => [...cur, newItem()]);
  }

  function addFromService(serviceId: string) {
    const svc = services.find((s) => s.id === serviceId);
    if (!svc) return;
    setItems((cur) => [
      ...cur,
      {
        key: crypto.randomUUID(),
        service_id: svc.id,
        name: svc.name,
        price: svc.price,
        billing: svc.billing,
        qty: 1,
      },
    ]);
    setPickerService("");
  }

  function patch(key: string, p: Partial<DraftLineItem>) {
    setItems((cur) => cur.map((li) => (li.key === key ? { ...li, ...p } : li)));
  }

  function remove(key: string) {
    setItems((cur) => cur.filter((li) => li.key !== key));
  }

  const computed = useMemo(() => {
    const filled = items.filter((li) => li.name.trim().length > 0);
    const monthly = filled
      .filter((li) => li.billing === "monthly")
      .reduce((s, li) => s + li.price * li.qty, 0);
    const yearly = filled
      .filter((li) => li.billing === "yearly")
      .reduce((s, li) => s + li.price * li.qty, 0);
    const oneTime = filled
      .filter((li) => li.billing === "one_time")
      .reduce((s, li) => s + li.price * li.qty, 0);
    const annualized = buildFee + oneTime + monthly * 12 + yearly;
    return { filled, monthly, yearly, oneTime, annualized };
  }, [items, buildFee]);

  async function submit(send: boolean) {
    if (!clientId) {
      toast.push({ type: "error", title: "Pick a client first." });
      return;
    }
    const filled = items.filter((li) => li.name.trim().length > 0);
    if (filled.length === 0 && buildFee === 0) {
      toast.push({
        type: "error",
        title: "Add a line item or a build fee before saving.",
      });
      return;
    }
    setSubmitting(send ? "send" : "draft");
    const result = await createAgreementAction({
      client_id: clientId,
      build_fee: buildFee,
      monthly_retainer: computed.monthly,
      line_items: filled.map((li) => ({
        service_id: li.service_id ?? null,
        name: li.name.trim(),
        price: li.price,
        billing: li.billing,
        qty: li.qty,
      })),
      send,
    });
    setSubmitting("");
    if (result.error) {
      toast.push({ type: "error", title: "Could not save", description: result.error });
      return;
    }
    toast.push({
      type: "success",
      title: send
        ? `${result.number} sent for signature`
        : `${result.number} saved as draft`,
    });
    reset();
    onClose();
    router.refresh();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New agreement"
      description="Build the document — line items, build fee, monthly retainer. Save as draft or send for signature."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={!!submitting}>
            Cancel
          </Button>
          <Button
            variant="ghost"
            onClick={() => submit(false)}
            disabled={!!submitting || !clientId}
          >
            {submitting === "draft" ? "Saving…" : "Save draft"}
          </Button>
          <Button
            variant="primary"
            onClick={() => submit(true)}
            disabled={!!submitting || !clientId}
          >
            {submitting === "send" ? "Sending…" : "Save & send"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Client" required>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className={selectCls}
            >
              {clients.length === 0 && <option value="">No clients yet</option>}
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Build fee (one-time)">
            <input
              type="number"
              min={0}
              step={50}
              value={buildFee}
              onChange={(e) => setBuildFee(Number(e.target.value) || 0)}
              className={inputCls + " tabular"}
            />
          </Field>
        </div>

        <div className="pt-2 mt-2 border-t border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="eyebrow">Line items</div>
            <div className="flex items-center gap-2">
              {services.length > 0 && (
                <select
                  value={pickerService}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v) addFromService(v);
                  }}
                  className={selectCls + " w-auto"}
                >
                  <option value="">+ Add from services</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {formatCurrency(s.price)}/
                      {s.billing === "one_time" ? "once" : s.billing === "monthly" ? "mo" : "yr"}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={addBlank}
                className="flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-ink-mute hover:text-ink transition-colors px-2 py-1.5 border border-border"
              >
                <Plus className="h-3 w-3" />
                Blank row
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {items.length === 0 && (
              <div className="text-[12px] text-ink-mute italic">
                No line items. Add one above.
              </div>
            )}
            {items.map((li) => (
              <div
                key={li.key}
                className="grid grid-cols-12 gap-2 items-start border border-border p-2 bg-bg"
              >
                <div className="col-span-12 sm:col-span-5">
                  <input
                    value={li.name}
                    onChange={(e) => patch(li.key, { name: e.target.value })}
                    placeholder="What this line item is for…"
                    className={inputCls}
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <input
                    type="number"
                    min={0}
                    step={10}
                    value={li.price}
                    onChange={(e) => patch(li.key, { price: Number(e.target.value) || 0 })}
                    className={inputCls + " tabular"}
                    placeholder="Price"
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={li.qty}
                    onChange={(e) => patch(li.key, { qty: Number(e.target.value) || 1 })}
                    className={inputCls + " tabular"}
                    placeholder="Qty"
                  />
                </div>
                <div className="col-span-3 sm:col-span-2">
                  <select
                    value={li.billing}
                    onChange={(e) =>
                      patch(li.key, {
                        billing: e.target.value as DraftLineItem["billing"],
                      })
                    }
                    className={selectCls}
                  >
                    <option value="one_time">Once</option>
                    <option value="monthly">/ Mo</option>
                    <option value="yearly">/ Yr</option>
                  </select>
                </div>
                <div className="col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => remove(li.key)}
                    className="h-8 w-8 grid place-items-center text-ink-mute hover:text-bad transition-colors"
                    aria-label="Remove line item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2 mt-2 border-t border-border">
          <div className="eyebrow mb-3">Totals</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-border">
            <Total label="Build fee" value={buildFee} accent="ink" />
            <Total label="One-time" value={computed.oneTime} accent="ink" />
            <Total label="Monthly" value={computed.monthly} accent="good" suffix="/mo" />
            <Total label="Yr 1" value={computed.annualized} accent="accent" />
          </div>
          <p className="text-[11px] text-ink-faint mt-2">
            Saving & sending will mark the client as <strong className="text-ink">Agreement Sent</strong>.
          </p>
        </div>
      </div>
    </Dialog>
  );
}

function Total({
  label,
  value,
  accent,
  suffix,
}: {
  label: string;
  value: number;
  accent: "ink" | "good" | "accent";
  suffix?: string;
}) {
  const color =
    accent === "good" ? "text-good" : accent === "accent" ? "text-accent" : "text-ink";
  return (
    <div className="bg-bg p-3">
      <div className="text-[10px] font-mono uppercase tracking-wider text-ink-mute">
        {label}
      </div>
      <div className={`mt-1 ${color} font-mono tabular text-[15px]`}>
        {formatCurrency(value)}
        {suffix && <span className="text-ink-mute ml-1 text-[11px]">{suffix}</span>}
      </div>
    </div>
  );
}
