import { useState } from "react";
import { Link } from "react-router";
import {
  Check,
  ChevronRight,
  ExternalLink,
  FileText,
  LockKeyhole,
  MapPin,
  Package,
  Truck,
  WalletCards,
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
  useBuyerOrdersQuery,
  useBuyerTrackingQuery,
  type NormalizedOrder,
} from "@/hooks/use-buyer-queries";
import { trackingStages } from "@/lib/mock-data";

function ShipmentJourneyContent({
  shipment,
  current,
  relatedOrderId,
}: {
  shipment: NormalizedOrder;
  current: number;
  relatedOrderId?: string;
}) {
  const formUrl = shipment.checkoutLinks?.googleFormOpen
    ? shipment.checkoutLinks.googleFormUrl || ""
    : "";
  const shopeeUrl = shipment.checkoutLinks?.shopeeOpen
    ? shipment.checkoutLinks.shopeeCheckoutUrl || ""
    : "";
  const showCheckoutBox = Boolean(formUrl || shopeeUrl);

  return (
    <div className="overflow-hidden rounded-xl">
      <div className="bg-sky-soft p-5 sm:p-6 rounded-t-xl">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-surface/80 text-primary-deep shadow-2xs">
            <Truck className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase text-primary-deep">
              {shipment.flag} {shipment.batch}
            </p>
            <h2 className="font-display text-base sm:text-lg font-bold text-foreground truncate">
              {shipment.item}
            </h2>
          </div>
        </div>
        <div className="mt-4 rounded-lg bg-surface/80 p-3">
          <p className="text-xs text-muted-foreground">Nomor Resi / Tracking</p>
          <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
            {shipment.resi?.length ? shipment.resi.join(", ") : "Menunggu input nomor resi dari Admin"}
          </p>
          {(shipment.boxNo || shipment.whName) && (
            <p className="mt-1 text-xs text-muted-foreground">
              {shipment.whName}
              {shipment.boxNo ? ` · Box ${shipment.boxNo}` : ""}
            </p>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6 bg-card rounded-b-xl border border-t-0 border-border">
        <h3 className="font-display font-bold text-foreground">Shipment journey</h3>
        {/* 7 Stages Stepper sesuai TrackingStatus ceciz-backend */}
        <div className="mt-6 grid grid-cols-7">
          {trackingStages.map((s, i) => (
            <div key={s} className="relative flex min-w-0 flex-col items-center text-center">
              <div
                className={`absolute left-0 right-0 top-3 h-0.5 ${
                  i <= current ? "bg-primary" : "bg-border"
                } ${i === 0 ? "left-1/2" : ""} ${i === trackingStages.length - 1 ? "right-1/2" : ""}`}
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
                className={`mt-2.5 text-[9px] sm:text-[10px] leading-tight break-words px-0.5 ${
                  i === current ? "font-bold text-primary-deep" : "text-muted-foreground"
                }`}
              >
                {s}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-7 rounded-xl border border-border p-4 bg-muted/40">
          <div className="flex gap-3 items-center">
            <MapPin className="size-5 shrink-0 text-primary-deep" />
            <div>
              <p className="font-bold text-foreground text-sm">{shipment.status}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {shipment.updatedAt && shipment.updatedAt !== "-"
                  ? `Diperbarui ${shipment.updatedAt}`
                  : `Gudang asal: ${shipment.whName}`}
              </p>
              {shipment.notes && (
                <p className="mt-1.5 text-xs text-foreground/90">{shipment.notes}</p>
              )}
            </div>
          </div>
        </div>

        {showCheckoutBox && (
          <div className="mt-4 rounded-xl border border-[#B7E4CD] bg-[#DDF4E8]/50 p-4 space-y-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#1E6B4A]">
                Paket Bisa di-CO
              </p>
              <p className="mt-0.5 text-xs text-[#1E6B4A]/90">
                Silakan isi Google Form detail pengiriman terlebih dahulu, lalu lanjutkan checkout Shopee.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {formUrl && (
                <Button asChild size="sm" className="bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold">
                  <a
                    href={formUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Isi Google Form
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              )}
              {shopeeUrl && (
                <Button asChild size="sm" variant="outline" className="border-[#1E6B4A]/30 bg-white font-bold text-[#1E6B4A]">
                  <a
                    href={shopeeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Checkout Shopee
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Relasi langsung ke Invoice & Detail Pesanan Batch terkait (PRD Group A §9) */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
          <Button asChild size="sm" variant="outline" className="font-bold">
            <Link to={`/payments?batch=${encodeURIComponent(shipment.batch)}`}>
              <WalletCards className="size-3.5" />
              Lihat Invoice Batch
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="font-bold">
            <Link to={relatedOrderId ? `/orders/${encodeURIComponent(relatedOrderId)}` : "/orders"}>
              <FileText className="size-3.5" />
              Detail Pesanan
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export function TrackingPage() {
  const { data: shipments = [], isLoading } = useBuyerTrackingQuery();
  const { data: orders = [] } = useBuyerOrdersQuery();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const selected = shipments.find((s) => s.id === selectedId) ?? shipments[0];
  const matchedOrder = selected
    ? orders.find(
        (o) =>
          (selected.batchId && o.batchId && o.batchId === selected.batchId) ||
          o.batch.toUpperCase() === selected.batch.toUpperCase()
      )
    : undefined;

  if (isLoading) {
    return (
      <AppShell>
        <PageHeader
          title="Tracking"
          description="Live progress pengiriman batch dari Admin CECIZ GO."
        />
        <div className="h-56 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-6" />
      </AppShell>
    );
  }

  if (!selected) {
    return (
      <AppShell>
        <PageHeader
          title="Tracking"
          description="Live progress pengiriman batch dari Admin CECIZ GO."
          action={
            <span
              className="grid size-10 place-items-center rounded-xl bg-muted text-muted-foreground"
              title="Read-only tracking"
            >
              <LockKeyhole className="size-4" />
            </span>
          }
        />
        <EmptyState
          title="Belum ada paket dalam pengiriman"
          description="Saat pesananmu masuk proses pengiriman oleh Admin, tahapan tracking live akan tampil di sini."
        />
      </AppShell>
    );
  }

  const current = selected.stageIndex;

  const handleCardClick = (s: NormalizedOrder) => {
    setSelectedId(s.id);
    setMobileDetailOpen(true);
  };

  return (
    <AppShell>
      <PageHeader
        title="Tracking"
        description="Live progress pengiriman batch yang diperbarui oleh Admin CECIZ GO."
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
              onClick={() => handleCardClick(s)}
              className={`w-full rounded-xl border bg-card p-4 text-left shadow-card cursor-pointer transition ${
                selected.id === s.id
                  ? "border-primary ring-2 ring-primary/10"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display font-bold text-foreground">
                    {s.flag} {s.batch}
                  </p>
                  <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{s.item}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-primary lg:hidden">Detail</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Status Paket</span>
                <StatusBadge status={s.status} />
              </div>
            </button>
          ))}
        </div>

        {/* Right Column: Desktop View Only */}
        <section className="hidden lg:block overflow-hidden rounded-xl border border-border bg-card shadow-card">
          <ShipmentJourneyContent
            shipment={selected}
            current={current}
            relatedOrderId={matchedOrder?.id}
          />
        </section>
      </div>

      {/* Mobile Pop-up Detail Modal */}
      <Dialog open={mobileDetailOpen} onOpenChange={setMobileDetailOpen}>
        <DialogContent className="max-w-md rounded-2xl p-4 sm:p-6 border border-[#CCDEF4] shadow-[0_12px_40px_rgba(41,69,106,0.18)] max-h-[90vh] overflow-y-auto">
          <DialogHeader className="sr-only">
            <DialogTitle>Shipment Detail {selected.batch}</DialogTitle>
            <DialogDescription>Live progress tracking untuk {selected.item}</DialogDescription>
          </DialogHeader>
          <ShipmentJourneyContent
            shipment={selected}
            current={current}
            relatedOrderId={matchedOrder?.id}
          />
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

export default TrackingPage;
