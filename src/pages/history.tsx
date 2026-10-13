import { useState } from "react";
import {
  CalendarRange,
  CheckCircle2,
  ChevronRight,
  Globe2,
  PackageCheck,
  Truck,
} from "lucide-react";
import { AppShell, EmptyState, PageHeader, StatusBadge } from "@/components/buyer-ui";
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
import { orders } from "@/lib/mock-data";

export function HistoryPage() {
  const [period, setPeriod] = useState("all");
  const [country, setCountry] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<(typeof orders)[number] | null>(null);

  const completedOrders = orders.filter((o) => o.status === "Completed");

  const filteredOrders = completedOrders
    .filter((o) => (country === "all" ? true : o.country.toLowerCase() === country.toLowerCase()))
    .filter((o) => (period === "all" ? true : o.date.includes(period)));

  return (
    <AppShell>
      <PageHeader
        title="Order History"
        description="Your completed and closed group orders. Inspect past items, payments, and tracking archives."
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
              <SelectItem value="Sep 2026">September 2026</SelectItem>
              <SelectItem value="Aug 2026">Agustus 2026</SelectItem>
              <SelectItem value="Jul 2026">Juli 2026</SelectItem>
              <SelectItem value="Jun 2026">Juni 2026</SelectItem>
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

      {filteredOrders.length ? (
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
                    {o.date} · {o.quantity} item{o.quantity > 1 ? "s" : ""}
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
                  <StatusBadge status="Completed" />
                  <StatusBadge status="Paid" />
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3F6FB5] ml-1">
                    Detail <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Tidak ada riwayat pesanan"
          description="Pesanan selesai pada filter negara atau periode ini belum ditemukan."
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
                  <StatusBadge status="Completed" />
                  <StatusBadge status="Paid" />
                </div>
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-1">
                ID Pesanan: {selectedOrder.id} · Diselesaikan
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-1">
              {/* Product Info */}
              <div className="rounded-xl bg-muted/50 p-4 border border-border">
                <p className="text-xs font-semibold text-muted-foreground">Item Dipesan</p>
                <p className="mt-1 font-bold text-foreground text-sm sm:text-base leading-snug">
                  {selectedOrder.item}
                </p>
                <div className="mt-2.5 flex items-center justify-between text-xs text-muted-foreground border-t border-border/60 pt-2">
                  <span>Jumlah: <strong>{selectedOrder.quantity} item</strong></span>
                  <span>Invoice: <strong>{selectedOrder.invoice || "INV-COMPLETED"}</strong></span>
                </div>
              </div>

              {/* Order Meta details */}
              <dl className="space-y-2.5 text-xs sm:text-sm">
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground flex items-center gap-1.5">
                    <CalendarRange className="size-3.5 text-[#3F6FB5]" /> Tanggal Order
                  </dt>
                  <dd className="font-semibold text-foreground">{selectedOrder.date}</dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground flex items-center gap-1.5">
                    <Truck className="size-3.5 text-[#3F6FB5]" /> Gudang Asal
                  </dt>
                  <dd className="font-semibold text-foreground">
                    {selectedOrder.whName || "International Hub"}
                  </dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground flex items-center gap-1.5">
                    <PackageCheck className="size-3.5 text-[#3F6FB5]" /> Nomor Resi
                  </dt>
                  <dd className="font-mono font-bold text-foreground">
                    {selectedOrder.resi?.join(", ") || `CECIZ-${selectedOrder.batch}-ID`}
                  </dd>
                </div>
              </dl>

              {/* Status Banner */}
              <div className="rounded-xl border border-[#B7E4CD] bg-[#DDF4E8]/60 p-3.5 flex items-center gap-3">
                <CheckCircle2 className="size-5 shrink-0 text-[#1E6B4A]" />
                <div className="text-xs">
                  <p className="font-bold text-[#1E6B4A]">Paket Telah Tiba & Selesai</p>
                  <p className="text-[#1E6B4A]/80 mt-0.5">
                    Group order ini telah ditutup dan pengiriman selesai dengan sukses.
                  </p>
                </div>
              </div>

              {/* Total Summary */}
              <div className="rounded-xl border border-border p-4 bg-card">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm text-foreground">Total Akhir Lunas</span>
                  <span className="font-display font-extrabold text-lg text-[#1E3A66]">
                    {selectedOrder.total}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Termasuk harga barang, EMS/cargo internasional, dan biaya admin jastip.
                </p>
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
