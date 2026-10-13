import { Link } from "react-router";
import { ArrowRight, CalendarClock, Truck } from "lucide-react";
import { AppShell, OrderCard, PageHeader, SummaryIcon } from "@/components/buyer-ui";
import { Button } from "@/components/ui/button";
import { orders, bills, notifications } from "@/lib/mock-data";
import { Announcements } from "@/components/announcements";
import { useBuyer } from "@/context/buyer-context";

export function DashboardPage() {
  const { profile } = useBuyer();
  const active = orders.filter((o) => o.status !== "Completed");

  return (
    <AppShell>
      <PageHeader
        title={`Hi, ${profile.name.split(" ")[0] || "Naya"} 👋`}
        description="Here’s what’s happening with your orders today."
      />

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          [String(active.length), "Active orders", "orders"],
          [
            String(bills.filter((b) => b.status === "Unpaid" || b.status === "Overdue").length),
            "Payments",
            "payment",
          ],
          [
            String(
              active.filter(
                (o) => o.status === "Arrived Warehouse" || o.status === "Arrived Indonesia"
              ).length
            ),
            "Batch arrived",
            "shipment",
          ],
          [String(notifications.filter((n) => n.unread).length), "New updates", "updates"],
        ].map(([v, l, t]) => (
          <div key={l} className="rounded-xl border border-border bg-card p-4 shadow-card">
            <SummaryIcon type={t as "orders" | "payment" | "shipment" | "updates"} />
            <p className="mt-4 font-display text-xl font-bold text-foreground">{v}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{l}</p>
          </div>
        ))}
      </section>

      {/* Announcements */}
      <Announcements />

      {/* Current Orders Section */}
      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-foreground">Current orders</h2>
            <p className="mt-1 text-xs text-muted-foreground">Your orders that are still moving</p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/orders" className="flex items-center gap-1 font-bold">
              View all <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {active.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>
      </section>

      {/* Next Payment & Latest Shipment Cards */}
      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-cream p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface/70 text-cream-foreground">
              <CalendarClock className="size-5" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase text-cream-foreground">Next payment</p>
              <h3 className="mt-1 font-display text-lg font-bold text-foreground">Tax · CH-025</h3>
              <p className="mt-1 text-sm text-muted-foreground">Rp86.000 due 24 Sep 2026</p>
              <Button asChild size="sm" className="mt-4 font-bold">
                <Link to="/payments">Review payment</Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-sky-soft p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface/70 text-primary-deep">
              <Truck className="size-5" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase text-primary-deep">Latest shipment</p>
              <h3 className="mt-1 font-display text-lg font-bold text-foreground">
                JP-014 reached Indonesia
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                The local delivery step is coming next.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4 font-bold bg-surface">
                <Link to="/tracking">View tracking</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

export default DashboardPage;
