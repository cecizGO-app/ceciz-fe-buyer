import { useState } from "react";
import { Check, LockKeyhole, MapPin, Package, Truck } from "lucide-react";
import { AppShell, PageHeader, StatusBadge } from "@/components/buyer-ui";
import { orders, trackingStages } from "@/lib/mock-data";

export function TrackingPage() {
  const shipments = orders.filter((o) =>
    ["Arrived Warehouse", "OTW Indonesia", "Arrived Indonesia"].includes(o.status)
  );
  const [selected, setSelected] = useState(shipments[1] ?? shipments[0]);

  if (!selected) return null;

  const current =
    selected.status === "Arrived Warehouse"
      ? 1
      : selected.status === "OTW Indonesia"
      ? 2
      : 3;

  return (
    <AppShell>
      <PageHeader
        title="Tracking"
        description="Live progress shared by CECIZ GO. Tracking is read only."
        action={
          <span
            className="grid size-10 place-items-center rounded-xl bg-muted text-muted-foreground"
            title="Read-only tracking"
          >
            <LockKeyhole className="size-4" />
          </span>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
        {/* Left Column: Shipment Packages List */}
        <div className="space-y-3">
          {shipments.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelected(s)}
              className={`w-full rounded-xl border bg-card p-4 text-left shadow-card cursor-pointer transition ${
                selected.id === s.id
                  ? "border-primary ring-2 ring-primary/10"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display font-bold text-foreground">
                    {s.flag} {s.batch}
                  </p>
                  <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{s.item}</p>
                </div>
                <StatusBadge status={s.status} />
              </div>
            </button>
          ))}
        </div>

        {/* Right Column: Selected Shipment Journey */}
        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
          <div className="bg-sky-soft p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-surface/80 text-primary-deep">
                <Truck className="size-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase text-primary-deep">{selected.batch}</p>
                <h2 className="font-display text-lg font-bold text-foreground">{selected.item}</h2>
              </div>
            </div>
            <div className="mt-4 rounded-lg bg-surface/70 p-3">
              <p className="text-xs text-muted-foreground">Resi</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                CECIZ-{selected.batch}-ID
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            <h3 className="font-display font-bold text-foreground">Shipment journey</h3>
            {/* 6 Stages Stepper persis Lovable */}
            <div className="mt-6 grid grid-cols-6">
              {trackingStages.map((s, i) => (
                <div key={s} className="relative flex min-w-0 flex-col items-center text-center">
                  <div
                    className={`absolute left-0 right-0 top-3 h-0.5 ${
                      i <= current ? "bg-primary" : "bg-border"
                    } ${i === 0 ? "left-1/2" : ""} ${i === 5 ? "right-1/2" : ""}`}
                  />
                  <span
                    className={`relative z-10 grid size-6 place-items-center rounded-full transition-colors ${
                      i <= current
                        ? "bg-primary text-primary-foreground"
                        : "border-2 border-border bg-surface text-muted-foreground"
                    }`}
                  >
                    {i < current ? (
                      <Check className="size-3" />
                    ) : i === current ? (
                      <MapPin className="size-3" />
                    ) : (
                      <Package className="size-3" />
                    )}
                  </span>
                  <span
                    className={`mt-3 hidden text-[10px] leading-tight sm:block ${
                      i === current ? "font-bold text-primary-deep" : "text-muted-foreground"
                    }`}
                  >
                    {s}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-xl border border-border p-4">
              <div className="flex gap-3">
                <MapPin className="size-5 shrink-0 text-primary-deep" />
                <div>
                  <p className="font-semibold text-foreground">{selected.status}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Updated 17 Sep 2026, 14:32 WIB
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export default TrackingPage;
