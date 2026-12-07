import { Link, useParams } from "react-router";
import { AlertCircle, ArrowLeft, Check, Circle, Truck } from "lucide-react";
import {
  AppShell,
  EmptyState,
  ErrorState,
  PageHeader,
  StatusBadge,
} from "@/components/buyer-ui";
import { PayDialog } from "@/components/pay-dialog";
import { Button } from "@/components/ui/button";
import {
  mergeOrderWithTracking,
  useBuyerInvoiceDetailQuery,
  useBuyerOrderDetailQuery,
  useBuyerOrdersQuery,
  useBuyerTrackingQuery,
} from "@/hooks/use-buyer-queries";
import { TRACKING_STAGES } from "@/types";

export function OrderDetailPage() {
  const { orderId } = useParams();
  const {
    data: detailOrder,
    isLoading: isDetailLoading,
    isError: isDetailError,
    error: detailError,
    refetch: refetchDetail,
  } = useBuyerOrderDetailQuery(orderId);
  const { data: ordersList = [], isLoading: isListLoading } = useBuyerOrdersQuery();
  const { data: trackingList = [] } = useBuyerTrackingQuery();

  const trackingByBatch = new Map(trackingList.map((t) => [t.batchId, t]));
  const rawOrder = detailOrder ?? ordersList.find((x) => x.id === orderId) ?? null;
  const o = rawOrder ? mergeOrderWithTracking(rawOrder, trackingByBatch) : null;

  const { data: invoiceDetail } = useBuyerInvoiceDetailQuery(
    o?.invoiceId || undefined,
    Boolean(o?.invoiceId)
  );

  if (isDetailLoading && isListLoading) {
    return (
      <AppShell>
        <div className="h-64 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-6" />
      </AppShell>
    );
  }

  if (isDetailError && !o) {
    return (
      <AppShell>
        <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2 font-bold">
          <Link to="/orders">
            <ArrowLeft className="size-4" />
            Back to orders
          </Link>
        </Button>
        <ErrorState
          message={detailError instanceof Error ? detailError.message : undefined}
          onRetry={() => void refetchDetail()}
        />
      </AppShell>
    );
  }

  if (!o) {
    return (
      <AppShell>
        <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2 font-bold">
          <Link to="/orders">
            <ArrowLeft className="size-4" />
            Back to orders
          </Link>
        </Button>
        <EmptyState
          title="Pesanan tidak ditemukan"
          description="Data pesanan tidak ditemukan atau belum tersedia di akun kamu."
        />
      </AppShell>
    );
  }

  const bill = invoiceDetail?.bill ?? null;
  const pay = bill?.status ?? o.payment;
  const isPricePending = bill ? !bill.available : pay === "Price Pending";
  const hasPendingProof = bill?.latestPaymentStatus === "PENDING" || pay === "Pending Verification";
  const canPay =
    !isPricePending &&
    !hasPendingProof &&
    o.orderStatus !== "CANCELLED" &&
    (pay === "Unpaid" || pay === "Overdue") &&
    Boolean(o.invoiceId || o.invoice !== "-") &&
    (bill ? bill.rawRemainingAmount > 0 : true);

  const current = o.orderStatus === "CANCELLED" ? -1 : o.stageIndex;

  return (
    <AppShell>
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2 font-bold">
        <Link to="/orders">
          <ArrowLeft className="size-4" />
          Back to orders
        </Link>
      </Button>

      <PageHeader
        title={o.batch}
        description={`${o.flag} ${o.country} group order`}
        action={<StatusBadge status={o.status} />}
      />

      <div className="grid gap-5 lg:grid-cols-[1.3fr_.7fr]">
        {/* Progress Stepper (7 Backend Stages) */}
        <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="font-display text-lg font-bold text-foreground">Order progress</h2>
          {o.orderStatus === "CANCELLED" ? (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-bold">Pesanan Dibatalkan</p>
                <p className="mt-1 text-xs">
                  Status pesanan ini adalah Cancelled. Hubungi Admin jika kamu membutuhkan klarifikasi.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-6">
              {TRACKING_STAGES.map((stage, i) => (
                <div key={stage.key} className="grid grid-cols-[32px_1fr] gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={`grid size-7 place-items-center rounded-full transition-colors ${
                        i <= current
                          ? "bg-primary text-primary-foreground"
                          : "border-2 border-border bg-surface text-muted-foreground"
                      }`}
                    >
                      {i < current ? (
                        <Check className="size-3.5" />
                      ) : (
                        <Circle className="size-2.5 fill-current" />
                      )}
                    </span>
                    {i < TRACKING_STAGES.length - 1 && (
                      <span
                        className={`h-9 w-0.5 ${i < current ? "bg-primary" : "bg-border"}`}
                      />
                    )}
                  </div>
                  <div className="pt-1">
                    <p
                      className={`text-sm font-semibold ${
                        i <= current ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {stage.label}
                    </p>
                    {i === current && (
                      <p className="mt-1 text-xs font-bold text-primary-deep">Current stage</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Aside: Details & Payment CTA */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 shadow-card">
            <h2 className="font-display font-bold text-foreground">Order details</h2>
            <dl className="mt-4 space-y-3 text-sm">
              {[
                ["Item", o.item],
                ["Quantity", `${o.quantity} item${o.quantity > 1 ? "s" : ""}`],
                ["Order date", o.date],
                ["Invoice", o.invoice],
                ["Total", bill ? bill.total : o.total],
                ...(bill && bill.rawPenaltyAmount > 0
                  ? [["Penalty", bill.penaltyAmount] as const]
                  : []),
                ...(bill && bill.rawTotalPaid > 0
                  ? [
                      ["Sudah dibayar", bill.totalPaid] as const,
                      ["Sisa tagihan", bill.remainingAmount] as const,
                    ]
                  : []),
                ["Deadline", o.deadlinePayment || bill?.due || "-"],
                ...(o.resi.length > 0 ? [["Resi", o.resi.join(", ")] as const] : []),
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-semibold text-foreground">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
              <span className="text-sm text-muted-foreground">Payment</span>
              <StatusBadge status={pay} />
            </div>

            {isPricePending && (
              <p className="mt-3 rounded-lg bg-cream p-3 text-xs text-cream-foreground">
                {invoiceDetail?.unavailableMessage ||
                  "Harga item batch ini sedang disiapkan Admin. Pembayaran akan terbuka setelah nominal tersedia."}
              </p>
            )}

            {bill?.rejectReason && pay !== "Paid" && !hasPendingProof && (
              <p className="mt-3 rounded-lg bg-destructive/5 border border-destructive/20 p-3 text-xs font-medium text-destructive">
                Pembayaran sebelumnya ditolak: {bill.rejectReason}. Silakan unggah ulang bukti baru.
              </p>
            )}

            {canPay && (
              <div className="mt-4 border-t border-border pt-4">
                <p className="mb-3 text-xs text-muted-foreground">
                  {bill && bill.rawTotalPaid > 0
                    ? `Sisa yang perlu dibayar: ${bill.remainingAmount}. Unggah bukti pelunasan agar diverifikasi Admin.`
                    : "Unggah bukti pembayaran pesanan agar dapat diverifikasi oleh Admin."}
                </p>
                <PayDialog
                  total={bill ? bill.total : o.total}
                  defaultAmount={bill ? bill.rawRemainingAmount : o.totalAmountNumber}
                  invoiceId={o.invoiceId || o.invoice}
                  label="Upload Payment Proof"
                  title="Pay order"
                />
              </div>
            )}

            {hasPendingProof && (
              <p className="mt-3 rounded-lg bg-cream p-3 text-xs text-cream-foreground">
                Bukti pembayaran kamu sedang menunggu verifikasi Admin.
              </p>
            )}
          </div>

          <Button
            asChild
            size="lg"
            className="w-full bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer"
          >
            <Link to="/tracking">
              <Truck className="size-4" />
              View Tracking
            </Link>
          </Button>
        </aside>
      </div>
    </AppShell>
  );
}

export default OrderDetailPage;
