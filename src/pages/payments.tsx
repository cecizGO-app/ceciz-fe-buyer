import { useState } from "react";
import { useSearchParams } from "react-router";
import { Boxes, ChevronDown, Receipt, WalletCards, X } from "lucide-react";
import { AppShell, EmptyState, PageHeader, StatusBadge } from "@/components/buyer-ui";
import { PayDialog } from "@/components/pay-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useBuyerHistoryPaymentsQuery,
  useBuyerInvoicePaymentsQuery,
  useBuyerInvoicesQuery,
  useBuyerTaxesQuery,
  useBuyerTaxPaymentsQuery,
} from "@/hooks/use-buyer-queries";
import type { Bill } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

function BillCard({
  bill,
  submitted,
  onSubmitted,
}: {
  bill: Bill;
  submitted: string[];
  onSubmitted: () => void;
}) {
  const [open, setOpen] = useState(false);
  const status = submitted.includes(bill.id) ? ("Pending Verification" as const) : bill.status;
  const isTax = bill.type === "Tax Payment";

  const { data: invAttempts = [] } = useBuyerInvoicePaymentsQuery(
    isTax ? undefined : bill.id,
    open && !isTax
  );
  const { data: taxAttempts = [] } = useBuyerTaxPaymentsQuery(
    isTax ? bill.id : undefined,
    open && isTax
  );
  const paymentAttempts = isTax ? taxAttempts : invAttempts;

  return (
    <article className="rounded-xl border border-border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-xl",
              isTax ? "bg-cream text-cream-foreground" : "bg-primary-soft text-primary-deep"
            )}
          >
            {isTax ? <Receipt className="size-5" /> : <Boxes className="size-5" />}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display font-bold text-foreground">{bill.id}</p>
            <p className="mt-1 truncate text-sm text-muted-foreground">
              {bill.flag} Batch {bill.batch}
              {bill.country ? ` · ${bill.country}` : ""}
            </p>
            <Badge
              className={cn(
                "mt-2 border-0 px-2 py-0.5 text-[10px] font-bold shadow-none",
                isTax ? "bg-cream text-cream-foreground" : "bg-lilac text-lilac-foreground"
              )}
            >
              {bill.type}
            </Badge>
          </div>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 border-y border-border py-4 text-sm">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{isTax ? "Tax amount" : "Batch total"}</p>
          <p className="mt-1 truncate font-bold text-foreground">{bill.total}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Deadline</p>
          <p className="mt-1 font-bold text-foreground">{bill.due}</p>
        </div>
      </div>

      <button
        type="button"
        className="mt-4 flex w-full items-center justify-between text-sm font-semibold cursor-pointer text-foreground"
        onClick={() => setOpen(!open)}
      >
        <span>View Breakdown</span>
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="mt-3 rounded-lg bg-muted p-4 text-sm">
          {bill.breakdown.map((row) => (
            <div className="flex justify-between gap-4 py-1" key={row.label}>
              <span className="text-muted-foreground">{row.label}</span>
              <strong className="max-w-[60%] text-right font-semibold text-foreground">
                {row.value}
              </strong>
            </div>
          ))}
          <div className="mt-3 flex justify-between border-t border-border pt-3">
            <span className="font-semibold text-foreground">Total</span>
            <strong className="text-foreground">{bill.total}</strong>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            {isTax
              ? "Rincian tagihan pajak untuk item kamu pada batch ini."
              : "Rincian tagihan pesanan kamu pada batch ini."}
          </p>

          {paymentAttempts.length > 0 && (
            <div className="mt-3 space-y-2 border-t border-border pt-3">
              <p className="text-xs font-bold text-foreground">Status Bukti Pembayaran Terunggah:</p>
              {paymentAttempts.map((att) => (
                <div
                  key={att.id}
                  className="rounded-lg border border-border bg-card p-2.5 text-xs space-y-1"
                >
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
        </div>
      )}

      {(status === "Unpaid" || status === "Overdue") && bill.available !== false && (
        <div className="mt-4">
          <PayDialog
            total={bill.remainingAmount && bill.remainingAmountNumber ? bill.remainingAmount : bill.total}
            invoiceId={isTax ? undefined : bill.id}
            taxId={isTax ? bill.id : undefined}
            label={isTax ? "Upload Tax Payment" : "Upload Payment Proof"}
            title={isTax ? "Pay tax bill" : "Pay batch bill"}
            onClosed={onSubmitted}
          />
        </div>
      )}
      {status === "Menunggu Harga" && (
        <p className="mt-4 rounded-lg bg-cream p-3 text-xs font-medium text-cream-foreground">
          Menunggu konfirmasi harga dari Admin sebelum pembayaran dapat dilakukan.
        </p>
      )}
    </article>
  );
}

export function PaymentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [submitted, setSubmitted] = useState<string[]>([]);
  const batchFilter = searchParams.get("batch")?.trim() || "";
  const normalizedBatchFilter = batchFilter.toLowerCase();

  const { data: apiInvoices = [], isLoading: isInvLoading } = useBuyerInvoicesQuery();
  const { data: apiTaxes = [], isLoading: isTaxLoading } = useBuyerTaxesQuery();
  const { data: paymentHistory = [], isLoading: isHistLoading } = useBuyerHistoryPaymentsQuery();

  const bills: Bill[] = [
    ...apiInvoices,
    ...apiTaxes.map((t) => ({
      id: t.id,
      type: "Tax Payment" as const,
      batch: t.releaseName || t.batch,
      country: t.country,
      flag: t.flag || "📦",
      summary: `${t.releaseName} (${t.releasePeriod})`,
      total: t.total,
      amountDueNumber: t.amountDueNumber,
      remainingAmount: t.remaining,
      remainingAmountNumber: t.remainingNumber,
      penaltyAmount: t.penalty,
      penaltyAmountNumber: t.penaltyNumber,
      due: t.due,
      status: t.status,
      breakdown: [
        { label: "Rilis Tax", value: t.releaseName },
        { label: "Periode", value: t.releasePeriod },
        { label: "Tagihan Tax", value: t.tax },
        ...(t.penaltyNumber > 0 ? [{ label: "Denda keterlambatan", value: t.penalty }] : []),
        ...(t.totalPaidNumber > 0 ? [{ label: "Sudah dibayar", value: t.totalPaid }] : []),
        ...(t.totalPaidNumber > 0 ? [{ label: "Sisa tagihan", value: t.remaining }] : []),
      ],
    })),
  ];

  const visibleBills = normalizedBatchFilter
    ? bills.filter(
        (b) =>
          b.batch.toLowerCase().includes(normalizedBatchFilter) ||
          b.id.toLowerCase().includes(normalizedBatchFilter) ||
          b.summary.toLowerCase().includes(normalizedBatchFilter)
      )
    : bills.filter((b) => b.status !== "Paid");

  const visibleHistory = normalizedBatchFilter
    ? paymentHistory.filter((p) => p.batch.toLowerCase().includes(normalizedBatchFilter))
    : paymentHistory;

  const isBillsLoading = isInvLoading || isTaxLoading;

  const clearBatchFilter = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("batch");
    setSearchParams(next, { replace: true });
  };

  return (
    <AppShell>
      <PageHeader
        title="Payments"
        description="Semua tagihan batch dan tax dari Admin dalam satu tempat, serta riwayat pembayaran yang telah diverifikasi."
      />
      {batchFilter && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CCDEF4] bg-[#EEF5FE] px-4 py-3 text-sm text-[#1E3B63]">
          <span>
            Menampilkan tagihan & riwayat terkait batch <strong>{batchFilter}</strong> (termasuk yang sudah lunas).
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearBatchFilter}
            className="h-8 gap-1 text-xs font-bold text-[#3F6FB5] hover:bg-white/70"
          >
            <X className="size-3.5" />
            Tampilkan Semua
          </Button>
        </div>
      )}
      <Tabs defaultValue="bills" className="w-full">
        <TabsList className="mb-5 grid h-11 w-full grid-cols-2 sm:w-80">
          <TabsTrigger value="bills" className="font-bold cursor-pointer">
            Bills ({visibleBills.length})
          </TabsTrigger>
          <TabsTrigger value="history" className="font-bold cursor-pointer">
            Payment history ({visibleHistory.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bills" className="space-y-3 mt-0 focus-visible:ring-0">
          {isBillsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-44 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-5"
                />
              ))}
            </div>
          ) : visibleBills.length > 0 ? (
            <>
              <p className="min-h-6 text-sm text-muted-foreground">
                {batchFilter
                  ? `${visibleBills.length} tagihan ditemukan untuk batch ${batchFilter}.`
                  : `${visibleBills.length} tagihan aktif tercatat pada akun kamu.`}
              </p>
              {visibleBills.map((bill) => (
                <BillCard
                  key={bill.id}
                  bill={bill}
                  submitted={submitted}
                  onSubmitted={() => setSubmitted((s) => [...s, bill.id])}
                />
              ))}
            </>
          ) : (
            <EmptyState
              title={
                batchFilter
                  ? `Belum ada tagihan untuk batch ${batchFilter}`
                  : "Tidak ada tagihan yang belum dibayar"
              }
              description={
                batchFilter
                  ? "Tagihan untuk batch ini belum diterbitkan atau coba tampilkan semua tagihan."
                  : "Saat Admin menerbitkan invoice batch atau tagihan pajak untuk pesananmu, tagihan akan muncul di sini."
              }
            />
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-3 mt-0 focus-visible:ring-0">
          {isHistLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-4"
                />
              ))}
            </div>
          ) : visibleHistory.length > 0 ? (
            <>
              <p className="min-h-6 text-sm text-muted-foreground">
                Daftar seluruh pembayaran batch & tax yang sudah diverifikasi Admin.
              </p>
              <div className="space-y-3">
                {visibleHistory.map((p) => (
                  <article
                    className="flex items-center justify-between gap-3.5 rounded-xl border border-border bg-card p-4 shadow-card"
                    key={p.id}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-deep">
                        <WalletCards className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">{p.type}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {p.date} · {p.batch} · {p.method}
                        </p>
                        <p className="mt-1 font-display font-bold text-foreground">{p.amount}</p>
                      </div>
                    </div>
                    <div className="shrink-0">
                      <StatusBadge status={p.status} />
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              title="Belum ada riwayat pembayaran"
              description="Pembayaran yang telah diverifikasi dan disetujui Admin akan tersimpan di sini."
            />
          )}
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}

export default PaymentsPage;
