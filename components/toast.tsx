"use client";

import { useEffect, useState, createContext, useContext, ReactNode } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastType = "success" | "error" | "info";
type ToastItem = { id: string; type: ToastType; title: string; description?: string };

type ToastContextValue = {
  push: (t: Omit<ToastItem, "id">) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be inside <ToastProvider>");
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  function push(t: Omit<ToastItem, "id">) {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setItems((prev) => [...prev, { ...t, id }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((x) => x.id !== id));
    }, 4500);
  }

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {items.map((t) => (
          <Toast key={t.id} item={t} onClose={() =>
            setItems((prev) => prev.filter((x) => x.id !== t.id))
          } />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function Toast({ item, onClose }: { item: ToastItem; onClose: () => void }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(true);
  }, []);

  const META = {
    success: { icon: CheckCircle2, color: "text-good", border: "border-good/40" },
    error: { icon: AlertCircle, color: "text-bad", border: "border-bad/40" },
    info: { icon: Info, color: "text-accent", border: "border-accent/40" },
  } as const;
  const meta = META[item.type];
  const Icon = meta.icon;

  return (
    <div
      className={cn(
        "pointer-events-auto border bg-bg-elevated shadow-xl px-4 py-3 flex items-start gap-3 transition-all duration-200",
        meta.border,
        visible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4"
      )}
    >
      <Icon className={cn("h-4 w-4 shrink-0 mt-0.5", meta.color)} strokeWidth={1.75} />
      <div className="flex-1 min-w-0">
        <div className="text-[13px] text-ink font-semibold">{item.title}</div>
        {item.description && (
          <div className="text-[12px] text-ink-mute mt-0.5">{item.description}</div>
        )}
      </div>
      <button
        onClick={onClose}
        className="text-ink-mute hover:text-ink"
        aria-label="Dismiss"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
