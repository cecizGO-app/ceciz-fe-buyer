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
      <section className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        {[
          [
            String(active.length),
            "Active orders",
            "orders",
            "Sedang berjalan",
            "bg-[#EBF3FC] text-[#1E3A66]",
          ],
          [
            String(bills.filter((b) => b.status === "Unpaid" || b.status === "Overdue").length),
            "Payments",
            "payment",
            "Perlu diselesaikan",
            "bg-[#FFF2D6] text-[#7A4F00]",
          ],
          [
            String(
              active.filter(
                (o) => o.status === "Arrived Warehouse" || o.status === "Arrived Indonesia"
              ).length
            ),
            "Batch arrived",
            "shipment",
            "Tiba di gudang",
            "bg-[#DDF4E8] text-[#1E6B4A]",
          ],
          [
            String(notifications.filter((n) => n.unread).length),
            "New updates",
            "updates",
            "Pemberitahuan baru",
            "bg-[#EBF3FC] text-[#3F6FB5]",
          ],
        ].map(([v, l, t, badgeText, badgeColor]) => (
          <div
            key={l}
            className="group rounded-2xl border border-[#E3EAF4] bg-white p-5 sm:p-6 shadow-[0_2px_8px_rgba(41,69,106,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ADC9EE] hover:shadow-[0_8px_24px_rgba(41,69,106,0.12)]"
          >
            <div className="flex items-start justify-between gap-2">
              <SummaryIcon type={t as "orders" | "payment" | "shipment" | "updates"} />
              <span
                className={`hidden sm:inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeColor}`}
              >
                {badgeText}
              </span>
            </div>
            <p className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-[#1E3A66] tracking-tight">
              {v}
            </p>
            <p className="mt-1 text-sm sm:text-[15px] font-bold text-[#5B6B85]">{l}</p>
          </div>
        ))}
      </section>

      {/* Announcements */}
      <Announcements />

      {/* Current Orders Section */}
      <section className="mt-9">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1E3A66]">
              Current orders
            </h2>
            <p className="mt-1 text-sm font-medium text-[#5B6B85]">
              Pesanan aktif kamu yang masih dalam proses pengiriman
            </p>
          </div>
          <Button asChild variant="ghost" size="sm" className="font-bold text-[#3F6FB5] hover:text-[#2F5C9E] text-sm">
            <Link to="/orders" className="flex items-center gap-1.5">
              <span>View all</span>
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {active.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>
      </section>

      {/* Next Payment & Latest Shipment Cards */}
      <section className="mt-9 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#F6D28A]/60 bg-[#FFF2D6] p-6 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/80 text-[#7A4F00] shadow-xs">
              <CalendarClock className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="inline-block rounded-full bg-[#7A4F00]/10 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#7A4F00]">
                Next payment
              </span>
              <h3 className="mt-2 font-display text-xl font-extrabold text-[#1E3A66]">
                Tax · CH-025
              </h3>
              <p className="mt-1 text-sm sm:text-[15px] font-semibold text-[#5B6B85]">
                Rp 86.000 · Jatuh tempo 24 Sep 2026
              </p>
              <Button
                asChild
                size="sm"
                className="mt-4 bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold h-10 px-4 text-sm cursor-pointer shadow-xs"
              >
                <Link to="/payments">Review payment</Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ADC9EE]/60 bg-[#E2ECF9] p-6 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/80 text-[#1E3A66] shadow-xs">
              <Truck className="size-6 text-[#3F6FB5]" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="inline-block rounded-full bg-[#3F6FB5]/10 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1E3A66]">
                Latest shipment
              </span>
              <h3 className="mt-2 font-display text-xl font-extrabold text-[#1E3A66]">
                JP-014 reached Indonesia
              </h3>
              <p className="mt-1 text-sm sm:text-[15px] font-semibold text-[#5B6B85]">
                Tahap pengiriman lokal akan segera dimulai.
              </p>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="mt-4 border-[#ADC9EE] bg-white text-[#1E3A66] font-bold h-10 px-4 text-sm hover:bg-[#F7FAFE] cursor-pointer shadow-xs"
              >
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
