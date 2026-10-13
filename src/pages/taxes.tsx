import { useState } from "react";
import { CalendarDays, ChevronRight } from "lucide-react";
import { AppShell, EmptyState, PageHeader, StatusBadge } from "@/components/buyer-ui";
import { PayDialog } from "@/components/pay-dialog";
import { taxes } from "@/lib/mock-data";

export function TaxesPage() {
  const [selected, setSelected] = useState(taxes[0]);
  const [submitted, setSubmitted] = useState<string[]>([]);

  if (!selected) {
    return (
      <AppShell>
        <PageHeader title="Tagihan Tax" />
        <EmptyState title="No tax bills yet" description="Tax bills from admin will appear here." />
      </AppShell>
    );
  }

  const statusOf = (t: typeof selected) =>
    submitted.includes(t.id) ? "Pending Verification" : t.status;

  return (
    <AppShell>
      <PageHeader
        title="Tagihan Tax"
        description="Tax bills from admin. Upload your payment proof before the deadline."
      />
      <div className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
        {/* Left Column: Tax Bills List */}
        <div className="space-y-3">
          {taxes.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelected(t)}
              className={`w-full rounded-xl border bg-card p-4 text-left shadow-card transition cursor-pointer ${
                selected.id === t.id
                  ? "border-primary ring-2 ring-primary/10"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-display font-bold text-foreground">{t.id}</p>
                  <p className="mt-1 text-sm text-muted-foreground">Batch {t.batch}</p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </div>
              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Tax amount</p>
                  <p className="font-bold text-foreground">{t.tax}</p>
                </div>
                <StatusBadge status={statusOf(t)} />
              </div>
            </button>
          ))}
        </div>

        {/* Right Column: Selected Tax Bill Details */}
        <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-7">
          <div className="flex items-start justify-between gap-4 border-b border-border pb-5">
            <div>
              <p className="text-xs font-bold uppercase text-primary-deep">Tax bill details</p>
              <h2 className="mt-1 font-display text-xl font-bold text-foreground">{selected.id}</h2>
            </div>
            <StatusBadge status={statusOf(selected)} />
          </div>

          <dl className="mt-5 space-y-4 text-sm">
            {[
              ["Buyer", "Naya Azzahra"],
              ["Release", selected.releaseName],
              ["Batch", selected.batch],
              ["Photocard quantity", `${selected.totalPc} PC`],
              ["Tax amount", selected.tax],
              ["Non-PC amount", selected.nonPc],
            ].map(([k, v]) => (
              <div className="flex justify-between gap-4" key={k}>
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="max-w-[65%] text-right font-semibold text-foreground">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 flex items-center justify-between border-y border-border py-4">
            <span className="font-display font-bold text-foreground">Total</span>
            <span className="font-display text-xl font-bold text-foreground">{selected.total}</span>
          </div>

          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays className="size-4 text-primary-deep" />
            Deadline: <strong className="text-foreground">{selected.due}</strong>
          </div>

          {statusOf(selected) === "Unpaid" || statusOf(selected) === "Overdue" ? (
            <div className="mt-6">
              <PayDialog
                key={selected.id}
                total={selected.total}
                label="Upload Tax Payment"
                title="Pay tax bill"
                onClosed={() => setSubmitted((s) => [...s, selected.id])}
              />
            </div>
          ) : null}
        </section>
      </div>
    </AppShell>
  );
}

export default TaxesPage;
