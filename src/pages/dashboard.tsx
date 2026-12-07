import { Link } from "react-router";
import { ArrowRight, CalendarClock, Truck } from "lucide-react";
import {
  AppShell,
  EmptyState,
  OrderCard,
  PageHeader,
  SummaryIcon,
} from "@/components/buyer-ui";
import { Announcements } from "@/components/announcements";
import { OpenBatchesSection } from "@/components/open-batches-section";
import { Button } from "@/components/ui/button";
import { useBuyer } from "@/context/buyer-context";
import {
  useBuyerInvoicesQuery,
  useBuyerNotificationsQuery,
  useBuyerOrdersQuery,
  useBuyerTaxesQuery,
  useBuyerTrackingQuery,
  useUnreadNotificationsCountQuery,
} from "@/hooks/use-buyer-queries";
import type { Bill } from "@/lib/mock-data";

export function DashboardPage() {
  const { profile, hasBackendSession } = useBuyer();

  const { data: orders = [], isLoading: isOrdersLoading } = useBuyerOrdersQuery();
  const { data: apiInvoices = [] } = useBuyerInvoicesQuery();
  const { data: apiTaxes = [] } = useBuyerTaxesQuery();
  const { data: apiTracking = [] } = useBuyerTrackingQuery();
  const { data: notifications = [] } = useBuyerNotificationsQuery();
  const { data: unreadCountApi } = useUnreadNotificationsCountQuery(hasBackendSession);

  const bills: Bill[] = [
    ...apiInvoices,
    ...apiTaxes.map((t) => ({
      id: t.id,
      type: "Tax Payment" as const,
      batch: t.batch,
      country: t.country,
      flag: t.flag,
      summary: `Tax · ${t.batch}`,
      total: t.total,
      due: t.due,
      status: t.status,
      breakdown: [],
    })),
  ];

  const active = orders.filter((o) => o.status !== "Completed" && o.status !== "Cancelled");
  const unpaidBills = bills.filter((b) => b.status === "Unpaid" || b.status === "Overdue");
  const nextBill = unpaidBills[0] || null;

  const arrivedCount = active.filter(
    (o) =>
      o.status === "Arrived Warehouse" ||
      o.status === "Arrived Indonesia" ||
      o.status === "Ready"
  ).length;

  const unreadUpdates =
    unreadCountApi !== undefined
      ? unreadCountApi
      : notifications.filter((n) => n.unread).length;

  const latestShipment = apiTracking[0] || active[0] || null;
  const firstName = profile.name.trim().split(/\s+/)[0] || "Kak";

  return (
    <AppShell>
      <PageHeader
        title={`Hi, ${firstName}`}
        description="Pantau status pesanan group order, tagihan, dan pengiriman paketmu secara real-time."
      />

      {hasBackendSession && profile.approvalStatus && profile.approvalStatus !== "APPROVED" && (
        <div
          className={`mb-6 flex flex-col gap-2 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            profile.approvalStatus === "REJECTED"
              ? "border-[#F6B8B8] bg-[#FDE3E3] text-[#9B2C2C]"
              : "border-[#F6D28A] bg-[#FFF2D6] text-[#7A4F00]"
          }`}
        >
          <div className="text-sm">
            <p className="font-bold">
              {profile.approvalStatus === "REJECTED"
                ? "Pengajuan akun buyer ditolak oleh Admin"
                : "Akun kamu sedang menunggu persetujuan Admin"}
            </p>
            <p className="mt-0.5 text-xs opacity-90">
              {profile.approvalStatus === "REJECTED"
                ? profile.approvalRejectReason ||
                  "Perbarui ID LINE dan grup LINE pada halaman Profil untuk pengajuan ulang."
                : "Kamu tetap bisa memantau batch, namun pembuatan pesanan baru akan aktif setelah akun disetujui."}
            </p>
          </div>
          <Button asChild size="sm" variant="outline" className="shrink-0 bg-white font-bold">
            <Link to="/profile">Cek Profil</Link>
          </Button>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4">
        {[
          [String(active.length), "Active orders", "orders"],
          [String(unpaidBills.length), "Payments", "payment"],
          [String(arrivedCount), "Batch arrived", "shipment"],
          [String(unreadUpdates), "New updates", "updates"],
        ].map(([v, l, t]) => (
          <div
            key={l}
            className="group flex flex-col justify-between rounded-2xl border border-[#E3EAF4] bg-white p-4.5 sm:p-5 shadow-[0_2px_8px_rgba(41,69,106,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ADC9EE] hover:shadow-[0_8px_24px_rgba(41,69,106,0.12)]"
          >
            <div className="flex items-center justify-between">
              <SummaryIcon type={t as "orders" | "payment" | "shipment" | "updates"} />
              <span className="font-display text-3xl sm:text-4xl font-extrabold text-[#1E3A66] tracking-tight">
                {v}
              </span>
            </div>
            <p className="mt-3.5 text-sm sm:text-[15px] font-bold text-[#5B6B85] text-left">
              {l}
            </p>
          </div>
        ))}
      </section>

      {/* Open Batches from Admin */}
      <OpenBatchesSection compact />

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
              Pesanan aktif kamu yang sedang diproses oleh Admin
            </p>
          </div>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="font-bold text-[#3F6FB5] hover:text-[#2F5C9E] text-sm"
          >
            <Link to="/orders" className="flex items-center gap-1.5">
              <span>View all</span>
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>

        {isOrdersLoading ? (
          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div
                key={idx}
                className="h-40 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-5"
              />
            ))}
          </div>
        ) : active.length > 0 ? (
          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {active.map((o) => (
              <OrderCard key={o.id} order={o} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Belum ada pesanan aktif"
            description="Pesanan yang kamu buat dari Open Group Order Batches akan langsung tampil di sini."
          />
        )}
      </section>

      {/* Next Payment & Latest Shipment Cards (100% Real Data) */}
      <section className="mt-9 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#F6D28A]/60 bg-[#FFF2D6] p-6 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/80 text-[#7A4F00] shadow-xs">
              <CalendarClock className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="inline-block rounded-full bg-[#7A4F00]/10 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#7A4F00]">
                Deadline payment
              </span>
              {nextBill ? (
                <>
                  <h3 className="mt-2 font-display text-xl font-extrabold text-[#1E3A66]">
                    {nextBill.type === "Tax Payment" ? "Tax" : "Invoice"} · {nextBill.batch}
                  </h3>
                  <p className="mt-1 text-sm sm:text-[15px] font-semibold text-[#5B6B85]">
                    {nextBill.total}
                    {nextBill.due && nextBill.due !== "-" ? ` · Jatuh tempo ${nextBill.due}` : ""}
                  </p>
                </>
              ) : (
                <>
                  <h3 className="mt-2 font-display text-xl font-extrabold text-[#1E3A66]">
                    Tidak ada tagihan tertunda
                  </h3>
                  <p className="mt-1 text-sm sm:text-[15px] font-semibold text-[#5B6B85]">
                    Semua invoice batch & pajak kamu saat ini sudah beres.
                  </p>
                </>
              )}
              <Button
                asChild
                size="sm"
                className="mt-4 bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold h-10 px-4 text-sm cursor-pointer shadow-xs"
              >
                <Link to="/payments">Review payments</Link>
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
              {latestShipment ? (
                <>
                  <h3 className="mt-2 font-display text-xl font-extrabold text-[#1E3A66]">
                    {latestShipment.batch} · {latestShipment.status}
                  </h3>
                  <p className="mt-1 text-sm sm:text-[15px] font-semibold text-[#5B6B85]">
                    {latestShipment.item}
                  </p>
                </>
              ) : (
                <>
                  <h3 className="mt-2 font-display text-xl font-extrabold text-[#1E3A66]">
                    Belum ada pengiriman aktif
                  </h3>
                  <p className="mt-1 text-sm sm:text-[15px] font-semibold text-[#5B6B85]">
                    Progress pengiriman paket yang di-update Admin akan tampil di sini.
                  </p>
                </>
              )}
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
