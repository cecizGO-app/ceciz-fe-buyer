import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Check, Circle, Truck } from "lucide-react";
import { AppShell, EmptyState, PageHeader, StatusBadge } from "@/components/buyer-ui";
import { PayDialog } from "@/components/pay-dialog";
import { Button } from "@/components/ui/button";
import {
  useBuyerOrderDetailQuery,
  useBuyerOrdersQuery,
  useBuyerTrackingDetailQuery,
} from "@/hooks/use-buyer-queries";
import { trackingStages, type PaymentStatus } from "@/lib/mock-data";

export function OrderDetailPage() {
  const { orderId } = useParams();
  const { data: detailOrder, isLoading: isDetailLoading } = useBuyerOrderDetailQuery(orderId);
  const { data: ordersList = [], isLoading: isListLoading } = useBuyerOrdersQuery();

  const o = detailOrder ?? ordersList.find((x) => x.id === orderId) ?? null;
  const { data: liveTracking } = useBuyerTrackingDetailQuery(o?.batchId, Boolean(o?.batchId));
  const [submittedPay, setSubmittedPay] = useState<PaymentStatus | null>(null);

  if (isDetailLoading && isListLoading) {
    return (
      <AppShell>
        <div className="h-64 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-6" />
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

  const pay = submittedPay ?? o.payment;
  const displayStatus = liveTracking?.status ?? o.status;
  const current = liveTracking ? liveTracking.stageIndex : o.stageIndex;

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
        action={<StatusBadge status={displayStatus} />}
      />

      <div className="grid gap-5 lg:grid-cols-[1.3fr_.7fr]">
        {/* Progress Stepper */}
        <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="font-display text-lg font-bold text-foreground">Order progress</h2>
          <div className="mt-6">
            {trackingStages.map((s, i) => (
              <div key={s} className="grid grid-cols-[32px_1fr] gap-3">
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
                  {i < trackingStages.length - 1 && (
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
                    {s}
                  </p>
                  {i === current && (
                    <p className="mt-1 text-xs font-bold text-primary-deep">Current stage</p>
                  )}
                </div>
              </div>
            ))}
          </div>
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
                ["Total", o.total],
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

            {(pay === "Unpaid" || pay === "Overdue") && (o.invoiceId || o.invoice !== "-") && (
              <div className="mt-4 border-t border-border pt-4">
                <p className="mb-3 text-xs text-muted-foreground">
                  Unggah bukti pembayaran pesanan agar dapat diverifikasi oleh Admin.
                </p>
                <PayDialog
                  total={o.total}
                  invoiceId={o.invoiceId || o.invoice}
                  label="Upload Payment Proof"
                  title="Pay order"
                  onClosed={() => setSubmittedPay("Pending Verification")}
                />
              </div>
            )}

            {pay === "Pending Verification" && (
              <p className="mt-3 rounded-lg bg-cream p-3 text-xs text-cream-foreground">
                Bukti pembayaran kamu sedang menunggu verifikasi Admin.
              </p>
            )}

            {pay === "Menunggu Harga" && (
              <p className="mt-3 rounded-lg bg-cream p-3 text-xs font-medium text-cream-foreground">
                Menunggu konfirmasi harga dari Admin sebelum pembayaran dapat dilakukan.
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
