import { useState } from "react";
import {
  Check,
  ChevronRight,
  ExternalLink,
  LockKeyhole,
  MapPin,
  Package,
  ShoppingBag,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBuyerTrackingQuery, type NormalizedOrder } from "@/hooks/use-buyer-queries";
import { getTodayWibDateString } from "@/lib/api";
import {
  canCheckoutWithLinks,
  isCheckoutPeriodOpen,
  isSafeHttpsUrl,
  toWibDateOnly,
} from "@/lib/checkout";
import { TRACKING_STAGES } from "@/types";

function ShipmentJourneyContent({
  shipment,
  current,
}: {
  shipment: NormalizedOrder;
  current: number;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const todayWib = getTodayWibDateString();
  const links = shipment.checkoutLinks;
  const isCheckoutStage = shipment.rawTrackingStatus === "BISA_DI_CO";
  const periodOpen = isCheckoutPeriodOpen(links, todayWib);
  const canOpenLinks = canCheckoutWithLinks(links, confirmed, todayWib);
  const startLabel = toWibDateOnly(links?.checkout_start_date);
  const endLabel = toWibDateOnly(links?.checkout_end_date);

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
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg bg-surface/80 p-3">
            <p className="text-xs text-muted-foreground">Nomor Resi / Tracking</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-foreground break-all">
              {shipment.resi.length > 0
                ? shipment.resi.join(", ")
                : "Menunggu input nomor resi dari Admin"}
            </p>
          </div>
          <div className="rounded-lg bg-surface/80 p-3">
            <p className="text-xs text-muted-foreground">Gudang & Box</p>
            <p className="mt-0.5 text-sm font-bold text-foreground">
              {shipment.whName !== "-" ? shipment.whName : "Gudang CECIZ"}
              {shipment.boxNo !== "-" ? ` · Box ${shipment.boxNo}` : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 bg-card rounded-b-xl border border-t-0 border-border">
        <h3 className="font-display font-bold text-foreground">Shipment journey</h3>
        {/* 7 Backend Stages Stepper */}
        <div className="mt-6 grid grid-cols-7">
          {TRACKING_STAGES.map((s, i) => (
            <div key={s.key} className="relative flex min-w-0 flex-col items-center text-center">
              <div
                className={`absolute left-0 right-0 top-3 h-0.5 ${
                  i <= current ? "bg-primary" : "bg-border"
                } ${i === 0 ? "left-1/2" : ""} ${
                  i === TRACKING_STAGES.length - 1 ? "right-1/2" : ""
                }`}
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
                {s.shortLabel}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-7 rounded-xl border border-border p-4 bg-muted/40">
          <div className="flex gap-3 items-start">
            <MapPin className="size-5 shrink-0 text-primary-deep mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-foreground text-sm">{shipment.status}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {shipment.updatedAt && shipment.updatedAt !== "-"
                  ? `Diperbarui ${shipment.updatedAt}`
                  : `Gudang asal: ${shipment.whName}`}
              </p>
              {shipment.notes && (
                <p className="mt-2 rounded-lg bg-surface p-2.5 text-xs text-foreground border border-border">
                  Catatan Admin: {shipment.notes}
                </p>
              )}
            </div>
          </div>
        </div>

        {isCheckoutStage && (
          <div className="mt-5 rounded-xl border border-[#B7E4CD] bg-[#EEF9F3] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="size-4 text-[#1E6B4A]" />
              <p className="text-sm font-bold text-[#1E6B4A]">
                Paket sudah masuk tahap Bisa di CO
              </p>
            </div>
            {links && periodOpen && links.google_form_open && links.shopee_open ? (
              <>
                {(startLabel || endLabel) && (
                  <p className="text-xs text-[#1E6B4A]/90">
                    Periode checkout: {startLabel || "-"} s.d. {endLabel || "-"} (WIB)
                  </p>
                )}
                <label className="flex items-start gap-2.5 cursor-pointer rounded-lg bg-white/80 p-3 border border-[#B7E4CD]">
                  <Checkbox
                    checked={confirmed}
                    onCheckedChange={(v) => setConfirmed(Boolean(v))}
                    className="mt-0.5"
                  />
                  <span className="text-xs font-medium text-[#1E3A66]">
                    Saya sudah melunasi tagihan dan siap melakukan checkout melalui Google Form &
                    Shopee.
                  </span>
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {isSafeHttpsUrl(links.google_form_url) && (
                    <Button
                      asChild
                      disabled={!canOpenLinks}
                      className={
                        canOpenLinks
                          ? "bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold"
                          : "pointer-events-none opacity-50 bg-[#3F6FB5] text-white font-bold"
                      }
                    >
                      <a
                        href={links.google_form_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Isi Google Form
                        <ExternalLink className="size-3.5" />
                      </a>
                    </Button>
                  )}
                  {isSafeHttpsUrl(links.shopee_checkout_url) && (
                    <Button
                      asChild
                      disabled={!canOpenLinks}
                      className={
                        canOpenLinks
                          ? "bg-[#1E6B4A] hover:bg-[#17553A] text-white font-bold"
                          : "pointer-events-none opacity-50 bg-[#1E6B4A] text-white font-bold"
                      }
                    >
                      <a
                        href={links.shopee_checkout_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Checkout di Shopee
                        <ExternalLink className="size-3.5" />
                      </a>
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-[#1E6B4A]/90">
                Link checkout Google Form / Shopee sedang ditutup atau di luar jadwal aktif dari
                Admin.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function TrackingPage() {
  const {
    data: shipments = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useBuyerTrackingQuery();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const selected = shipments.find((s) => s.id === selectedId) ?? shipments[0];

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

      {isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : isLoading ? (
        <div className="h-56 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-6" />
      ) : !selected ? (
        <EmptyState
          title="Belum ada paket dalam pengiriman"
          description="Saat pesananmu masuk proses pengiriman oleh Admin, tahapan tracking live akan tampil di sini."
        />
      ) : (
        <>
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
                key={selected.id}
                shipment={selected}
                current={selected.stageIndex}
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
                key={`modal-${selected.id}`}
                shipment={selected}
                current={selected.stageIndex}
              />
            </DialogContent>
          </Dialog>
        </>
      )}
    </AppShell>
  );
}

export default TrackingPage;
