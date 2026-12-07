import { useState } from "react";
import { Boxes, ChevronDown, Receipt, WalletCards } from "lucide-react";
import {
  AppShell,
  EmptyState,
  ErrorState,
  PageHeader,
  StatusBadge,
} from "@/components/buyer-ui";
import { PayDialog } from "@/components/pay-dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  taxToBill,
  useBuyerHistoryPaymentsQuery,
  useBuyerInvoiceDetailQuery,
  useBuyerInvoicePaymentsQuery,
  useBuyerInvoicesQuery,
  useBuyerTaxDetailQuery,
  useBuyerTaxesQuery,
  useBuyerTaxPaymentsQuery,
} from "@/hooks/use-buyer-queries";
import { formatRupiah } from "@/lib/api";
import type { Bill } from "@/types";
import { cn } from "@/lib/utils";

function BillCard({ bill }: { bill: Bill }) {
  const [open, setOpen] = useState(false);
  const isTax = bill.type === "Tax Payment";

  const { data: invDetail } = useBuyerInvoiceDetailQuery(
    isTax ? undefined : bill.id,
    open && !isTax
  );
  const { data: taxDetail } = useBuyerTaxDetailQuery(
    isTax ? bill.id : undefined,
    open && isTax
  );
  const { data: invAttempts = [] } = useBuyerInvoicePaymentsQuery(
    isTax ? undefined : bill.id,
    open && !isTax
  );
  const { data: taxAttempts = [] } = useBuyerTaxPaymentsQuery(
    isTax ? bill.id : undefined,
    open && isTax
  );

  const effectiveBill: Bill = isTax
    ? taxDetail
      ? taxToBill(taxDetail)
      : bill
    : invDetail?.bill ?? bill;

  const paymentAttempts = isTax
    ? taxDetail?.payments?.length
      ? taxDetail.payments
      : taxAttempts
    : invDetail?.payments?.length
      ? invDetail.payments
      : invAttempts;

  const breakdownRows =
    isTax && taxDetail?.breakdownList?.length
      ? taxDetail.breakdownList.map((row) => ({
          label: `${row.batchCode} · ${row.itemDesc} (${row.qty}x ${row.category})`,
          value: formatRupiah(row.subtotalTax),
        }))
      : effectiveBill.breakdown;

  const isPendingProof =
    effectiveBill.latestPaymentStatus === "PENDING" ||
    effectiveBill.status === "Pending Verification";

  const canPay =
    effectiveBill.available &&
    !isPendingProof &&
    (effectiveBill.status === "Unpaid" || effectiveBill.status === "Overdue") &&
    effectiveBill.rawRemainingAmount > 0;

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
            <p className="truncate font-display font-bold text-foreground">{effectiveBill.id}</p>
            <p className="mt-1 truncate text-sm text-muted-foreground">
              {effectiveBill.flag} Batch {effectiveBill.batch}
              {effectiveBill.country ? ` · ${effectiveBill.country}` : ""}
            </p>
            <Badge
              className={cn(
                "mt-2 border-0 px-2 py-0.5 text-[10px] font-bold shadow-none",
                isTax ? "bg-cream text-cream-foreground" : "bg-lilac text-lilac-foreground"
              )}
            >
              {effectiveBill.type}
            </Badge>
          </div>
        </div>
        <StatusBadge status={effectiveBill.status} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 border-y border-border py-4 text-sm">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">
            {isTax ? "Tax amount" : "Batch total"}
          </p>
          <p className="mt-1 truncate font-bold text-foreground">{effectiveBill.total}</p>
          {effectiveBill.rawTotalPaid > 0 && effectiveBill.rawRemainingAmount > 0 && (
            <p className="mt-0.5 text-[11px] font-semibold text-primary-deep">
              Sisa: {effectiveBill.remainingAmount}
            </p>
          )}
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Deadline</p>
          <p className="mt-1 font-bold text-foreground">{effectiveBill.due}</p>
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
          {breakdownRows.map((row, idx) => (
            <div className="flex justify-between gap-4 py-1" key={`${row.label}-${idx}`}>
              <span className="text-muted-foreground">{row.label}</span>
              <strong className="max-w-[60%] text-right font-semibold text-foreground">
                {row.value}
              </strong>
            </div>
          ))}
          {effectiveBill.rawPenaltyAmount > 0 && (
            <div className="flex justify-between gap-4 py-1 text-xs font-semibold text-destructive">
              <span>Denda keterlambatan</span>
              <span>{effectiveBill.penaltyAmount}</span>
            </div>
          )}
          <div className="mt-3 flex justify-between border-t border-border pt-3">
            <span className="font-semibold text-foreground">
              {effectiveBill.rawTotalPaid > 0 ? "Sisa Tagihan" : "Total"}
            </span>
            <strong className="text-foreground">
              {effectiveBill.rawTotalPaid > 0 ? effectiveBill.remainingAmount : effectiveBill.total}
            </strong>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            {isTax
              ? "Rincian tagihan pajak untuk item kamu pada batch ini."
              : "Rincian tagihan pesanan kamu pada batch ini."}
          </p>

          {paymentAttempts.length > 0 && (
            <div className="mt-3 space-y-2 border-t border-border pt-3">
              <p className="text-xs font-bold text-foreground">
                Status Bukti Pembayaran Terunggah:
              </p>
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

      {!effectiveBill.available && (
        <p className="mt-4 rounded-lg bg-cream p-3 text-xs font-medium text-cream-foreground">
          {invDetail?.unavailableMessage ||
            "Nominal tagihan sedang disiapkan Admin. Upload bukti bayar akan aktif setelah harga tersedia."}
        </p>
      )}

      {effectiveBill.rejectReason && !isPendingProof && effectiveBill.status !== "Paid" && (
        <p className="mt-4 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs font-medium text-destructive">
          Bukti sebelumnya ditolak: {effectiveBill.rejectReason}. Silakan unggah ulang bukti baru.
        </p>
      )}

      {isPendingProof && (
        <p className="mt-4 rounded-lg bg-cream p-3 text-xs font-medium text-cream-foreground">
          Bukti pembayaran kamu sedang menunggu verifikasi Admin.
        </p>
      )}

      {canPay && (
        <div className="mt-4">
          <PayDialog
            total={effectiveBill.total}
            defaultAmount={effectiveBill.rawRemainingAmount}
            invoiceId={isTax ? undefined : effectiveBill.id}
            taxId={isTax ? effectiveBill.id : undefined}
            label={isTax ? "Upload Tax Payment" : "Upload Payment Proof"}
            title={isTax ? "Pay tax bill" : "Pay batch bill"}
          />
        </div>
      )}
    </article>
  );
}

export function PaymentsPage() {
  const {
    data: apiInvoices = [],
    isLoading: isInvLoading,
    isError: isInvError,
    error: invError,
    refetch: refetchInv,
  } = useBuyerInvoicesQuery();
  const {
    data: apiTaxes = [],
    isLoading: isTaxLoading,
    isError: isTaxError,
    error: taxError,
    refetch: refetchTax,
  } = useBuyerTaxesQuery();
  const {
    data: paymentHistory = [],
    isLoading: isHistLoading,
    isError: isHistError,
    error: histError,
    refetch: refetchHist,
  } = useBuyerHistoryPaymentsQuery();

  const bills: Bill[] = [...apiInvoices, ...apiTaxes.map(taxToBill)];
  const unpaidBills = bills.filter((b) => b.status !== "Paid");
  const isBillsLoading = isInvLoading || isTaxLoading;
  const isBillsError = isInvError || isTaxError;
  const billsErrorMessage =
    (invError instanceof Error ? invError.message : undefined) ||
    (taxError instanceof Error ? taxError.message : undefined);

  return (
    <AppShell>
      <PageHeader
        title="Payments"
        description="Semua tagihan batch dan tax dari Admin dalam satu tempat, serta riwayat pembayaran yang telah diverifikasi."
      />
      <Tabs defaultValue="bills" className="w-full">
        <TabsList className="mb-5 grid h-11 w-full grid-cols-2 sm:w-80">
          <TabsTrigger value="bills" className="font-bold cursor-pointer">
            Bills ({unpaidBills.length})
          </TabsTrigger>
          <TabsTrigger value="history" className="font-bold cursor-pointer">
            Payment history ({paymentHistory.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bills" className="space-y-3 mt-0 focus-visible:ring-0">
          {isBillsError ? (
            <ErrorState
              message={billsErrorMessage}
              onRetry={() => {
                void refetchInv();
                void refetchTax();
              }}
            />
          ) : isBillsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-44 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-5"
                />
              ))}
            </div>
          ) : unpaidBills.length > 0 ? (
            <>
              <p className="min-h-6 text-sm text-muted-foreground">
                {unpaidBills.length} tagihan aktif tercatat pada akun kamu.
              </p>
              {unpaidBills.map((bill) => (
                <BillCard key={bill.id} bill={bill} />
              ))}
            </>
          ) : (
            <EmptyState
              title="Tidak ada tagihan yang belum dibayar"
              description="Saat kamu membuat pesanan PO atau Admin menerbitkan invoice pajak, tagihan akan muncul di sini."
            />
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-3 mt-0 focus-visible:ring-0">
          {isHistError ? (
            <ErrorState
              message={histError instanceof Error ? histError.message : undefined}
              onRetry={() => void refetchHist()}
            />
          ) : isHistLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-4"
                />
              ))}
            </div>
          ) : paymentHistory.length > 0 ? (
            <>
              <p className="min-h-6 text-sm text-muted-foreground">
                Daftar seluruh pembayaran batch yang sudah diverifikasi Admin.
              </p>
              <div className="space-y-3">
                {paymentHistory.map((p) => (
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
