import { useState } from "react";
import { CalendarDays, ChevronRight } from "lucide-react";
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
import { useBuyerTaxesQuery, type NormalizedTax } from "@/hooks/use-buyer-queries";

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
  return (
    <>
      <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="text-xs font-bold uppercase text-primary-deep tracking-wide">
            Tax bill details
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-foreground">{tax.id}</h2>
        </div>
        <StatusBadge status={status} />
      </div>

      <dl className="mt-5 space-y-3.5 text-sm">
        {[
          ["Buyer", buyerName],
          ["Release", tax.releaseName],
          ["Batch", tax.batch],
          ["Photocard quantity", `${tax.totalPc} PC`],
          ["Tax amount", tax.tax],
          ["Non-PC amount", tax.nonPc],
        ].map(([k, v]) => (
          <div className="flex justify-between gap-4" key={k}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="max-w-[65%] text-right font-semibold text-foreground">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex items-center justify-between border-y border-border py-4">
        <span className="font-display font-bold text-foreground">Total</span>
        <span className="font-display text-xl font-bold text-foreground">{tax.total}</span>
      </div>

      <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
        <CalendarDays className="size-4 text-primary-deep" />
        Deadline: <strong className="text-foreground">{tax.due}</strong>
      </div>

      {status === "Unpaid" || status === "Overdue" ? (
        <div className="mt-6">
          <PayDialog
            key={tax.id}
            total={tax.total}
            taxId={tax.id}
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
                  <p className="truncate font-display font-bold text-foreground">{t.id}</p>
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
