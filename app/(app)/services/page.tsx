import { PageHeader } from "@/components/page-header";
import { getServices } from "@/lib/data/services";
import { formatCurrency } from "@/lib/utils";
import { NewServiceButton } from "./new-service-button";

const BILLING_LABEL = {
  one_time: "one-time",
  monthly: "/ month",
  yearly: "/ year",
} as const;

export default async function ServicesPage() {
  const services = await getServices();
  return (
    <div>
      <PageHeader
        eyebrow="Catalog"
        title="Services"
        subtitle="The building blocks of every agreement. Mix and match for any client."
        actions={<NewServiceButton />}
      />

      {services.length === 0 ? (
        <div className="border border-dashed border-border bg-surface/40 p-12 text-center rise rise-2">
          <div className="text-[13px] text-ink-mute">No services yet.</div>
          <div className="text-[11px] text-ink-faint font-mono uppercase tracking-wider mt-1">
            Add your first service to start building agreements.
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border rise rise-2">
        {services.map((s) => (
          <div
            key={s.id}
            className="bg-bg p-7 hover:bg-surface transition-colors group"
          >
            <div className="flex items-start justify-between mb-6">
              <span className="text-[10px] font-mono uppercase tracking-wider text-ink-faint">
                {s.category}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-ink-faint">
                {s.billing.replace("_", " ")}
              </span>
            </div>
            <h3 className="display text-[24px] leading-[1.1] text-ink group-hover:text-accent transition-colors">
              {s.name}
            </h3>
            <p className="text-[13px] text-ink-mute mt-3 leading-relaxed">
              {s.description}
            </p>
            <div className="mt-6 pt-4 border-t border-border flex items-baseline gap-2">
              <span className="display text-[32px] leading-none text-ink tabular">
                {formatCurrency(s.price)}
              </span>
              <span className="text-[11px] text-ink-mute font-mono">
                {BILLING_LABEL[s.billing]}
              </span>
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}
