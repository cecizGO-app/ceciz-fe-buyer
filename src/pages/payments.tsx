import { useState } from "react";
import { Boxes, ChevronDown, Receipt, WalletCards } from "lucide-react";
import { AppShell, PageHeader, StatusBadge } from "@/components/buyer-ui";
import { PayDialog } from "@/components/pay-dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { bills, paymentHistory } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

function BillCard({
  bill,
  submitted,
  onSubmitted,
}: {
  bill: (typeof bills)[number];
  submitted: string[];
  onSubmitted: () => void;
}) {
  const [open, setOpen] = useState(false);
  const status = submitted.includes(bill.id) ? ("Pending Verification" as const) : bill.status;
  const isTax = bill.type === "Tax Payment";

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
              {bill.flag} Batch {bill.batch} · {bill.country}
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
              ? "This is the final amount assigned to your items for this batch."
              : "This is the final amount for your items in this batch."}
          </p>
        </div>
      )}

      {(status === "Unpaid" || status === "Overdue") && (
        <div className="mt-4">
          <PayDialog
            total={bill.total}
            label={isTax ? "Upload Tax Payment" : "Upload Payment Proof"}
            title={isTax ? "Pay tax bill" : "Pay batch bill"}
            onClosed={onSubmitted}
          />
        </div>
      )}
    </article>
  );
}

export function PaymentsPage() {
  const [submitted, setSubmitted] = useState<string[]>([]);
  const unpaidBills = bills.filter((b) => b.status !== "Paid" && !submitted.includes(b.id));

  return (
    <AppShell>
      <PageHeader
        title="Payments"
        description="Semua tagihan batch dan tax kamu dalam satu tempat, serta riwayat pembayaran yang telah diselesaikan."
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
          <p className="min-h-6 text-sm text-muted-foreground">
            {unpaidBills.length > 0
              ? `${unpaidBills.length} tagihan menunggu konfirmasi / pembayaran kamu.`
              : "Semua tagihan sudah dibayar. Mantap!"}
          </p>
          {unpaidBills.length > 0 ? (
            unpaidBills.map((bill) => (
              <BillCard
                key={bill.id}
                bill={bill}
                submitted={submitted}
                onSubmitted={() => setSubmitted((s) => [...s, bill.id])}
              />
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-[#CCDEF4] bg-[#FFFFFF]/60 p-8 text-center">
              <p className="font-bold text-[#1E3A66]">Tidak ada tagihan yang belum dibayar</p>
              <p className="mt-1 text-xs text-[#5B6B85]">
                Semua invoice telah lunas dan tercatat di riwayat pembayaran.
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-3 mt-0 focus-visible:ring-0">
          <p className="min-h-6 text-sm text-muted-foreground">
            Daftar seluruh pembayaran batch & tax yang sudah terverifikasi dan disetujui.
          </p>
          <div className="space-y-3">
            {paymentHistory.map((p) => (
              <article
                className="flex items-center justify-between gap-3.5 rounded-xl border border-border bg-card p-4 shadow-card"
                key={`${p.batch}-${p.type}-${p.date}`}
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
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}

export default PaymentsPage;
