import { useState } from "react";
import { AlertTriangle, CalendarDays, ChevronRight } from "lucide-react";
import { AppShell, EmptyState, PageHeader, StatusBadge } from "@/components/buyer-ui";
import { PayDialog } from "@/components/pay-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBuyer } from "@/context/buyer-context";
import {
  useBuyerTaxDetailQuery,
  useBuyerTaxesQuery,
  type NormalizedTax,
} from "@/hooks/use-buyer-queries";

function TaxDetailBody({
  tax,
  buyerName,
  status,
  onPaySuccess,
}: {
  tax: NormalizedTax;
  buyerName: string;
  status: string;
  onPaySuccess: () => void;
}) {
  const { data: detailTax } = useBuyerTaxDetailQuery(tax.id);
  const resolved = detailTax ?? tax;
  const effectiveStatus =
    status === "Pending Verification" ? status : resolved.status;

  return (
    <>
      <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="text-xs font-bold uppercase text-primary-deep tracking-wide">
            Tax bill details
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-foreground">
            {resolved.releaseName}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">{resolved.releasePeriod}</p>
        </div>
        <StatusBadge status={effectiveStatus} />
      </div>

      {resolved.showCheckoutReminder && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F6D28A] bg-[#FFF2D6] p-3 text-xs text-[#7A4F00]">
          <AlertTriangle className="size-4 shrink-0 mt-0.5" />
          <span>
            Pengingat checkout: Segera selesaikan pembayaran tax dan checkout sebelum batas simpan ({resolved.maxCheckoutDate}).
          </span>
        </div>
      )}

      {resolved.rejectReason && (
        <div className="mt-4 rounded-xl border border-[#F6B8B8] bg-[#FDE3E3] p-3 text-xs text-[#9B2C2C]">
          <p className="font-bold">Pembayaran sebelumnya ditolak:</p>
          <p className="mt-0.5">{resolved.rejectReason}</p>
        </div>
      )}

      <dl className="mt-5 space-y-3.5 text-sm">
        {[
          ["Buyer", buyerName],
          ["Release", resolved.releaseName],
          ["Periode", resolved.releasePeriod],
          ["Tagihan Tax", resolved.tax],
          ...(resolved.penaltyNumber > 0 ? [["Denda keterlambatan", resolved.penalty]] : []),
          ...(resolved.totalPaidNumber > 0 ? [["Sudah dibayar", resolved.totalPaid]] : []),
          ...(resolved.totalPaidNumber > 0 ? [["Sisa tagihan", resolved.remaining]] : []),
        ].map(([k, v]) => (
          <div className="flex justify-between gap-4" key={k}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="max-w-[65%] text-right font-semibold text-foreground">{v}</dd>
          </div>
        ))}
      </dl>

      {resolved.breakdownList.length > 0 && (
        <div className="mt-5 rounded-xl border border-border bg-muted/40 p-3.5 space-y-2">
          <p className="text-xs font-bold text-foreground">Rincian Item</p>
          {resolved.breakdownList.map((row, idx) => (
            <div key={`${row.item}-${idx}`} className="flex justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-foreground truncate">{row.item}</p>
                <p className="text-muted-foreground">
                  {row.country} · {row.qty} × {row.rate}
                </p>
              </div>
              <span className="shrink-0 font-bold text-foreground">{row.subtotal}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between border-y border-border py-4">
        <span className="font-display font-bold text-foreground">Total Tagihan</span>
        <span className="font-display text-xl font-bold text-foreground">{resolved.total}</span>
      </div>

      <div className="mt-4 space-y-1.5 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-primary-deep" />
          Deadline: <strong className="text-foreground">{resolved.due}</strong>
        </div>
        {resolved.maxCheckoutDate && resolved.maxCheckoutDate !== "-" && (
          <p className="text-xs">
            Batas maksimal checkout: <strong className="text-foreground">{resolved.maxCheckoutDate}</strong>
          </p>
        )}
      </div>

      {resolved.payments.length > 0 && (
        <div className="mt-5 space-y-2 border-t border-border pt-4">
          <p className="text-xs font-bold text-foreground">Riwayat Upload Bukti Tax</p>
          {resolved.payments.map((att) => (
            <div key={att.id} className="rounded-lg border border-border bg-muted/30 p-2.5 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  {att.method} · {att.amount}
                </span>
                <StatusBadge status={att.status} />
              </div>
              <p className="text-[11px] text-muted-foreground">{att.date}</p>
              {att.rejectReason && (
                <p className="text-[11px] font-semibold text-[#9B2C2C]">
                  Catatan Admin: {att.rejectReason}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {effectiveStatus === "Unpaid" || effectiveStatus === "Overdue" ? (
        <div className="mt-6">
          <PayDialog
            key={resolved.id}
            total={resolved.remainingNumber > 0 ? resolved.remaining : resolved.total}
            taxId={resolved.id}
            label="Upload Tax Payment"
            title="Pay tax bill"
            onClosed={onPaySuccess}
          />
        </div>
      ) : null}
    </>
  );
}

export function TaxesPage() {
  const { profile } = useBuyer();
  const { data: taxes = [], isLoading } = useBuyerTaxesQuery();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const selected = taxes.find((t) => t.id === selectedId) ?? taxes[0];
  const buyerDisplayName = profile.name || profile.email || "Buyer CECIZ GO";

  if (isLoading) {
    return (
      <AppShell>
        <PageHeader
          title="Tagihan Tax"
          description="Daftar tagihan pajak impor dari Admin CECIZ GO."
        />
        <div className="h-48 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-6" />
      </AppShell>
    );
  }

  if (!selected) {
    return (
      <AppShell>
        <PageHeader
          title="Tagihan Tax"
          description="Daftar tagihan pajak impor dari Admin CECIZ GO."
        />
        <EmptyState
          title="Belum ada tagihan tax"
          description="Saat Admin menerbitkan invoice pajak untuk batch pesananmu, rincian tagihan akan muncul di sini."
        />
      </AppShell>
    );
  }

  const statusOf = (t: NormalizedTax) =>
    submitted.includes(t.id) ? "Pending Verification" : t.status;

  const handleCardClick = (t: NormalizedTax) => {
    setSelectedId(t.id);
    setMobileDetailOpen(true);
  };

  return (
    <AppShell>
      <PageHeader
        title="Tagihan Tax"
        description="Tagihan pajak dari Admin. Unggah bukti pembayaran sebelum tanggal jatuh tempo."
      />
      <div className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
        {/* Left Column: Tax Bills List */}
        <div className="space-y-3">
          {taxes.map((t) => (
            <button
              key={t.id}
              onClick={() => handleCardClick(t)}
              className={`w-full rounded-xl border bg-card p-4 text-left shadow-card transition cursor-pointer ${
                selected.id === t.id
                  ? "border-primary ring-2 ring-primary/10"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-display font-bold text-foreground">{t.releaseName}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t.releasePeriod} · Deadline {t.due}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-primary lg:hidden">Detail</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </div>
              </div>
              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Total tax</p>
                  <p className="font-bold text-foreground">{t.total}</p>
                </div>
                <StatusBadge status={statusOf(t)} />
              </div>
            </button>
          ))}
        </div>

        {/* Right Column: Desktop View Only */}
        <section className="hidden lg:block rounded-xl border border-border bg-card p-6 shadow-card sm:p-7">
          <TaxDetailBody
            tax={selected}
            buyerName={buyerDisplayName}
            status={statusOf(selected)}
            onPaySuccess={() => setSubmitted((s) => [...s, selected.id])}
          />
        </section>
      </div>

      {/* Mobile Pop-up Detail Dialog */}
      <Dialog open={mobileDetailOpen} onOpenChange={setMobileDetailOpen}>
        <DialogContent className="max-w-md rounded-2xl p-6 border border-[#CCDEF4] shadow-[0_12px_40px_rgba(41,69,106,0.18)] max-h-[90vh] overflow-y-auto">
          <DialogHeader className="sr-only">
            <DialogTitle>Tax Bill Detail {selected.id}</DialogTitle>
            <DialogDescription>Rincian tagihan tax untuk batch {selected.batch}</DialogDescription>
          </DialogHeader>
          <TaxDetailBody
            tax={selected}
            buyerName={buyerDisplayName}
            status={statusOf(selected)}
            onPaySuccess={() => {
              setSubmitted((s) => [...s, selected.id]);
              setMobileDetailOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

export default TaxesPage;
