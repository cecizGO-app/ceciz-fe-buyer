import { useMemo, useState } from "react";
import {
  CalendarRange,
  CheckCircle2,
  ChevronRight,
  Globe2,
  PackageCheck,
  Truck,
} from "lucide-react";
import {
  AppShell,
  EmptyState,
  ErrorState,
  PageHeader,
  StatusBadge,
} from "@/components/buyer-ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  mergeOrderWithTracking,
  useBuyerHistoryBatchesQuery,
  useBuyerOrdersQuery,
  useBuyerTrackingQuery,
} from "@/hooks/use-buyer-queries";
import type { OrderStatus } from "@/types";

interface HistoryDisplayItem {
  id: string;
  batchId: string;
  batch: string;
  country: string;
  flag: string;
  item: string;
  quantity: number | null;
  date: string;
  total: string;
  invoice: string;
  invoiceStatusLabel: string;
  trackingStatusLabel: OrderStatus;
  isFullyDone: boolean;
  whName: string;
  resi: string[];
}

export function HistoryPage() {
  const [period, setPeriod] = useState("all");
  const [country, setCountry] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<HistoryDisplayItem | null>(null);

  const {
    data: historyBatches = [],
    isLoading: isHistLoading,
    isError: isHistError,
    error: histError,
    refetch: refetchHist,
  } = useBuyerHistoryBatchesQuery();
  const { data: allOrders = [], isLoading: isOrdersLoading } = useBuyerOrdersQuery();
  const { data: trackingList = [] } = useBuyerTrackingQuery();

  const completedOrders = useMemo(() => {
    const trackingByBatch = new Map(trackingList.map((t) => [t.batchId, t]));
    const ordersByBatch = new Map(
      allOrders.map((o) => [o.batchId, mergeOrderWithTracking(o, trackingByBatch)])
    );

    const map = new Map<string, HistoryDisplayItem>();

    for (const h of historyBatches) {
      const matchedOrder = ordersByBatch.get(h.batchId);
      const matchedTracking = trackingByBatch.get(h.batchId);
      const effectiveTrackingStatus: OrderStatus =
        matchedOrder?.status ||
        matchedTracking?.status ||
        (h.batchStatus.toUpperCase() === "ARCHIVED" ? "Completed" : "Ordered");
      const isFullyDone =
        effectiveTrackingStatus === "Completed" ||
        h.batchStatus.toUpperCase() === "ARCHIVED";

      map.set(h.batchId || h.id, {
        id: h.id,
        batchId: h.batchId,
        batch: h.batch,
        country: h.country,
        flag: h.flag,
        item: matchedOrder?.item || h.title,
        quantity: matchedOrder?.quantity ?? null,
        date: h.date,
        total: h.total,
        invoice: matchedOrder?.invoice !== "-" && matchedOrder?.invoice ? matchedOrder.invoice : h.invoiceCode,
        invoiceStatusLabel: h.invoiceStatus.toUpperCase() === "PAID" ? "Paid" : h.invoiceStatus,
        trackingStatusLabel: effectiveTrackingStatus,
        isFullyDone,
        whName: matchedOrder?.whName || matchedTracking?.whName || "-",
        resi: matchedOrder?.resi?.length ? matchedOrder.resi : matchedTracking?.resi || [],
      });
    }

    for (const rawOrder of allOrders) {
      const o = mergeOrderWithTracking(rawOrder, trackingByBatch);
      const key = o.batchId || o.id;
      if (o.status === "Completed" && !map.has(key)) {
        map.set(key, {
          id: o.id,
          batchId: o.batchId,
          batch: o.batch,
          country: o.country,
          flag: o.flag,
          item: o.item,
          quantity: o.quantity,
          date: o.date,
          total: o.total,
          invoice: o.invoice,
          invoiceStatusLabel: o.payment,
          trackingStatusLabel: o.status,
          isFullyDone: true,
          whName: o.whName,
          resi: o.resi,
        });
      }
    }

    return Array.from(map.values());
  }, [historyBatches, allOrders, trackingList]);

  const availablePeriods = useMemo(() => {
    const set = new Set<string>();
    for (const o of completedOrders) {
      const parts = o.date.trim().split(/\s+/);
      if (parts.length >= 3) {
        set.add(`${parts[1]} ${parts[2]}`);
      }
    }
    return Array.from(set);
  }, [completedOrders]);

  const filteredOrders = completedOrders
    .filter((o) => (country === "all" ? true : o.country.toLowerCase() === country.toLowerCase()))
    .filter((o) => (period === "all" ? true : o.date.includes(period)));

  const isLoading = isHistLoading && isOrdersLoading;

  return (
    <AppShell>
      <PageHeader
        title="Order History"
        description="Arsip invoice lunas dan pesanan group order kamu di CECIZ GO."
      />

      {/* Filter Controls: Country & Period */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Globe2 className="size-4 text-[#3F6FB5]" />
          <Select value={country} onValueChange={setCountry}>
            <SelectTrigger className="h-10 w-40 sm:w-44 bg-white border-[#CCDEF4] font-semibold text-xs text-[#1E3A66]">
              <SelectValue placeholder="Semua Negara" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Negara</SelectItem>
              <SelectItem value="Korea">🇰🇷 Korea</SelectItem>
              <SelectItem value="Japan">🇯🇵 Japan</SelectItem>
              <SelectItem value="China">🇨🇳 China</SelectItem>
              <SelectItem value="Thailand">🇹🇭 Thailand</SelectItem>
              <SelectItem value="Indonesia">🇮🇩 Indonesia</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <CalendarRange className="size-4 text-[#3F6FB5]" />
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="h-10 w-40 sm:w-44 bg-white border-[#CCDEF4] font-semibold text-xs text-[#1E3A66]">
              <SelectValue placeholder="Semua Periode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Periode</SelectItem>
              {availablePeriods.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {(country !== "all" || period !== "all") && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setCountry("all");
              setPeriod("all");
            }}
            className="text-xs font-semibold text-[#3F6FB5] hover:text-[#1E3A66] cursor-pointer"
          >
            Reset Filter
          </Button>
        )}
      </div>

      {isHistError ? (
        <ErrorState
          message={histError instanceof Error ? histError.message : undefined}
          onRetry={() => void refetchHist()}
        />
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-5"
            />
          ))}
        </div>
      ) : filteredOrders.length ? (
        <div className="space-y-3">
          {filteredOrders.map((o) => (
            <article
              key={o.id}
              onClick={() => setSelectedOrder(o)}
              className="group cursor-pointer rounded-xl border border-border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-[#ADC9EE] hover:shadow-[0_6px_20px_rgba(41,69,106,0.1)] sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5"
            >
              <div className="flex gap-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-xl shadow-2xs">
                  {o.flag}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-display font-bold text-foreground">
                      {o.batch} · {o.country}
                    </p>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm font-semibold text-[#1E3A66] group-hover:text-[#3F6FB5]">
                    {o.item}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {o.date}
                    {o.quantity !== null
                      ? ` · ${o.quantity} item${o.quantity > 1 ? "s" : ""}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-3 sm:mt-0 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                <div className="text-left sm:text-right">
                  <p className="text-[11px] text-muted-foreground">Total Pembayaran</p>
                  <p className="font-display font-bold text-foreground text-sm sm:text-base">
                    {o.total}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={o.trackingStatusLabel} />
                  <StatusBadge status={o.invoiceStatusLabel} />
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3F6FB5] ml-1">
                    Detail{" "}
                    <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Belum ada riwayat pesanan selesai"
          description="Batch yang invoice-nya sudah lunas atau berstatus selesai dari Admin akan tersimpan di halaman ini."
        />
      )}

      {/* Historical Order Detail Modal */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        {selectedOrder && (
          <DialogContent className="max-w-md rounded-2xl p-6 border border-[#CCDEF4] shadow-[0_12px_40px_rgba(41,69,106,0.18)] max-h-[90vh] overflow-y-auto">
            <DialogHeader className="border-b border-border pb-4 text-left">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{selectedOrder.flag}</span>
                  <div>
                    <p className="text-xs font-bold uppercase text-primary-deep tracking-wide">
                      Riwayat Pesanan
                    </p>
                    <DialogTitle className="text-lg font-bold text-foreground">
                      {selectedOrder.batch} · {selectedOrder.country}
                    </DialogTitle>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={selectedOrder.trackingStatusLabel} />
                  <StatusBadge status={selectedOrder.invoiceStatusLabel} />
                </div>
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-1">
                ID Referensi: {selectedOrder.id}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-1">
              <div className="rounded-xl bg-muted/50 p-4 border border-border">
                <p className="text-xs font-semibold text-muted-foreground">Item / Batch</p>
                <p className="mt-1 font-bold text-foreground text-sm sm:text-base leading-snug">
                  {selectedOrder.item}
                </p>
                <div className="mt-2.5 flex items-center justify-between text-xs text-muted-foreground border-t border-border/60 pt-2">
                  <span>
                    Jumlah:{" "}
                    <strong>
                      {selectedOrder.quantity !== null ? `${selectedOrder.quantity} item` : "-"}
                    </strong>
                  </span>
                  <span>
                    Invoice: <strong>{selectedOrder.invoice}</strong>
                  </span>
                </div>
              </div>

              <dl className="space-y-2.5 text-xs sm:text-sm">
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground flex items-center gap-1.5">
                    <CalendarRange className="size-3.5 text-[#3F6FB5]" /> Tanggal Batch
                  </dt>
                  <dd className="font-semibold text-foreground">{selectedOrder.date}</dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground flex items-center gap-1.5">
                    <Truck className="size-3.5 text-[#3F6FB5]" /> Gudang Asal
                  </dt>
                  <dd className="font-semibold text-foreground">{selectedOrder.whName}</dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground flex items-center gap-1.5">
                    <PackageCheck className="size-3.5 text-[#3F6FB5]" /> Nomor Resi
                  </dt>
                  <dd className="font-mono font-bold text-foreground">
                    {selectedOrder.resi.join(", ") || "-"}
                  </dd>
                </div>
              </dl>

              {selectedOrder.isFullyDone && (
                <div className="rounded-xl border border-[#B7E4CD] bg-[#DDF4E8]/60 p-3.5 flex items-center gap-3">
                  <CheckCircle2 className="size-5 shrink-0 text-[#1E6B4A]" />
                  <div className="text-xs">
                    <p className="font-bold text-[#1E6B4A]">Paket Telah Tiba & Selesai</p>
                    <p className="text-[#1E6B4A]/80 mt-0.5">
                      Group order ini telah ditutup dan pengiriman selesai dengan sukses.
                    </p>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-border p-4 bg-card">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm text-foreground">Total Akhir Lunas</span>
                  <span className="font-display font-extrabold text-lg text-[#1E3A66]">
                    {selectedOrder.total}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  onClick={() => setSelectedOrder(null)}
                  className="w-full bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer"
                >
                  Tutup Rincian
                </Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </AppShell>
  );
}

export default HistoryPage;
