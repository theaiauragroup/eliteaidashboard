"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/dialog";
import { Button } from "@/components/button";
import { Field, inputCls, selectCls } from "@/components/form-field";
import { useToast } from "@/components/toast";
import { Plus } from "lucide-react";
import { createServiceAction } from "@/lib/actions/services";

const CATEGORIES = ["Voice", "Messaging", "Web", "Bundle", "Setup", "Integration", "Custom"];

export function NewServiceButton() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [billing, setBilling] = useState<"monthly" | "yearly" | "one_time">("monthly");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();
  const router = useRouter();

  function reset() {
    setName("");
    setDescription("");
    setPrice("");
    setBilling("monthly");
    setCategory(CATEGORIES[0]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !price) return;
    setSubmitting(true);
    const result = await createServiceAction({
      name: name.trim(),
      description: description.trim() || undefined,
      price: Number(price),
      billing,
      category,
    });
    setSubmitting(false);
    if (result.error) {
      toast.push({ type: "error", title: "Could not save service", description: result.error });
      return;
    }
    toast.push({ type: "success", title: `${name} added to catalog` });
    reset();
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <Button
        variant="primary"
        icon={<Plus className="h-3 w-3" />}
        onClick={() => setOpen(true)}
      >
        New service
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="New service"
        description="Add a new offering to your catalog. Used in agreements."
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={(e) => submit(e as unknown as React.FormEvent)}
              disabled={!name.trim() || !price || submitting}
            >
              {submitting ? "Saving…" : "Add to catalog"}
            </Button>
          </>
        }
      >
        <form onSubmit={submit} className="space-y-4">
          <Field label="Service name" required>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="AI Voice Receptionist"
              className={inputCls}
              autoFocus
            />
          </Field>
          <Field label="Description">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="24/7 AI phone agent that books appointments and qualifies leads."
              className={inputCls + " resize-none"}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Price" required>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="499"
                className={inputCls}
              />
            </Field>
            <Field label="Billing">
              <select
                value={billing}
                onChange={(e) =>
                  setBilling(e.target.value as "monthly" | "yearly" | "one_time")
                }
                className={selectCls}
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
                <option value="one_time">One-time</option>
              </select>
            </Field>
            <Field label="Category">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={selectCls}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </form>
      </Dialog>
    </>
  );
}
