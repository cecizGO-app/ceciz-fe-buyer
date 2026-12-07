import { useState } from "react";
import { AlertCircle, CalendarDays, ChevronRight } from "lucide-react";
import {
  AppShell,
  EmptyState,
  ErrorState,
  PageHeader,
  StatusBadge,
} from "@/components/buyer-ui";
import { PayDialog } from "@/components/pay-dialog";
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
import { useBuyer } from "@/context/buyer-context";
import {
  useBuyerTaxDetailQuery,
  useBuyerTaxesQuery,
  type NormalizedTax,
} from "@/hooks/use-buyer-queries";
import { formatRupiah } from "@/lib/api";

function TaxDetailBody({
  tax,
  buyerName,
  onPaySuccess,
}: {
  tax: NormalizedTax;
  buyerName: string;
  onPaySuccess?: () => void;
}) {
  const { data: detailData } = useBuyerTaxDetailQuery(tax.id, Boolean(tax.id));
  const detail = detailData ?? tax;

  const isPendingProof =
    detail.latestPaymentStatus === "PENDING" || detail.status === "Pending Verification";
  const canPay =
    !isPendingProof &&
    (detail.status === "Unpaid" || detail.status === "Overdue") &&
    detail.rawRemainingAmount > 0;

  return (
    <>
      <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="text-xs font-bold uppercase text-primary-deep tracking-wide">
            Tax bill details
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-foreground">
            {detail.releaseName || detail.id}
          </h2>
          {detail.releasePeriod && (
            <p className="mt-0.5 text-xs text-muted-foreground">{detail.releasePeriod}</p>
          )}
        </div>
        <StatusBadge status={detail.status} />
      </div>

      {detail.showCheckoutReminder && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Pengingat Checkout</p>
            <p className="mt-0.5">
              Batas maksimal checkout pelunasan pajak: {detail.maxCheckoutDate || detail.due}.
            </p>
          </div>
        </div>
      )}

      <dl className="mt-5 space-y-3 text-sm">
        {[
          ["Buyer", buyerName],
          ["Release", detail.releaseName],
          ["Batch", detail.batch],
          ["Photocard quantity", `${detail.totalPc} PC`],
          ["Tax amount", detail.tax],
          ["Non-PC amount", detail.nonPc],
          ...(detail.rawPenaltyAmount > 0 ? [["Denda", detail.penalty] as const] : []),
          ...(detail.rawTotalPaid > 0
            ? [
                ["Sudah dibayar", detail.totalPaid] as const,
                ["Sisa tagihan", detail.remainingAmount] as const,
              ]
            : []),
        ].map(([k, v]) => (
          <div className="flex justify-between gap-4" key={k}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="max-w-[65%] text-right font-semibold text-foreground">{v}</dd>
          </div>
        ))}
      </dl>

      {detail.breakdownList.length > 0 && (
        <div className="mt-5 rounded-xl bg-muted/60 p-4 text-xs">
          <p className="mb-2 font-bold text-foreground">Rincian Item per Batch</p>
          <div className="space-y-1.5">
            {detail.breakdownList.map((row, idx) => (
              <div key={`${row.batchId}-${idx}`} className="flex justify-between gap-3">
                <span className="text-muted-foreground">
                  {row.batchCode} · {row.itemDesc} ({row.qty}x {row.category})
                </span>
                <strong className="shrink-0 font-semibold text-foreground">
                  {formatRupiah(row.subtotalTax)}
                </strong>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex items-center justify-between border-y border-border py-4">
        <span className="font-display font-bold text-foreground">
          {detail.rawTotalPaid > 0 ? "Sisa Pembayaran" : "Total"}
        </span>
        <span className="font-display text-xl font-bold text-foreground">
          {detail.rawTotalPaid > 0 ? detail.remainingAmount : detail.total}
        </span>
      </div>

      <div className="mt-4 space-y-1.5 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-primary-deep" />
          Deadline: <strong className="text-foreground">{detail.due}</strong>
        </div>
        {detail.maxCheckoutDate && detail.maxCheckoutDate !== "-" && (
          <p className="text-xs pl-6">
            Batas maksimal checkout: <strong className="text-foreground">{detail.maxCheckoutDate}</strong>
          </p>
        )}
      </div>

      {detail.payments.length > 0 && (
        <div className="mt-5 space-y-2 border-t border-border pt-4">
          <p className="text-xs font-bold text-foreground">Riwayat Upload Bukti Tax</p>
          {detail.payments.map((att) => (
            <div
              key={att.id}
              className="rounded-lg border border-border bg-muted/40 p-2.5 text-xs space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  {att.method} · {att.amount}
                </span>
                <StatusBadge status={att.status} />
              </div>
              <p className="text-[11px] text-muted-foreground">{att.date}</p>
              {att.rejectReason && (
                <p className="text-[11px] font-semibold text-destructive">
                  Alasan penolakan: {att.rejectReason}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {detail.rejectReason && !isPendingProof && detail.status !== "Paid" && (
        <p className="mt-4 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs font-medium text-destructive">
          Pembayaran sebelumnya ditolak: {detail.rejectReason}. Silakan unggah ulang bukti baru.
        </p>
      )}

      {isPendingProof && (
        <p className="mt-4 rounded-lg bg-cream p-3 text-xs font-medium text-cream-foreground">
          Bukti pembayaran tax kamu sedang menunggu verifikasi Admin.
        </p>
      )}

      {canPay && (
        <div className="mt-6">
          <PayDialog
            key={detail.id}
            total={detail.total}
            defaultAmount={detail.rawRemainingAmount}
            taxId={detail.id}
            label="Upload Tax Payment"
            title="Pay tax bill"
            onClosed={onPaySuccess}
          />
        </div>
      )}
    </>
  );
}

export function TaxesPage() {
  const { profile } = useBuyer();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const {
    data: taxes = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useBuyerTaxesQuery(statusFilter === "ALL" ? undefined : { status: statusFilter });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const selected = taxes.find((t) => t.id === selectedId) ?? taxes[0];
  const buyerDisplayName = profile.name || profile.email || "Buyer CECIZ GO";

  const handleCardClick = (t: NormalizedTax) => {
    setSelectedId(t.id);
    setMobileDetailOpen(true);
  };

  return (
    <AppShell>
      <PageHeader
        title="Tagihan Tax"
        description="Tagihan pajak dari Admin. Unggah bukti pembayaran sebelum tanggal jatuh tempo."
        action={
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-10 w-44 bg-white">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua status</SelectItem>
              <SelectItem value="RELEASED">Released / Unpaid</SelectItem>
              <SelectItem value="OVERDUE">Overdue</SelectItem>
              <SelectItem value="PAID">Paid</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      {isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : isLoading ? (
        <div className="h-48 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-6" />
      ) : !selected ? (
        <EmptyState
          title="Belum ada tagihan tax"
          description="Saat Admin menerbitkan invoice pajak untuk batch pesananmu, rincian tagihan akan muncul di sini."
        />
      ) : (
        <>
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
                      <p className="truncate font-display font-bold text-foreground">
                        {t.releaseName || t.id}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {t.flag} Batch {t.batch}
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
                    <StatusBadge status={t.status} />
                  </div>
                </button>
              ))}
            </div>

            {/* Right Column: Desktop View Only */}
            <section className="hidden lg:block rounded-xl border border-border bg-card p-6 shadow-card sm:p-7">
              <TaxDetailBody tax={selected} buyerName={buyerDisplayName} />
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
                onPaySuccess={() => setMobileDetailOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </>
      )}
    </AppShell>
  );
}

export default TaxesPage;
