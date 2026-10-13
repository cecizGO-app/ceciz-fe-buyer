import { useState } from "react";
import { CalendarRange } from "lucide-react";
import { AppShell, EmptyState, PageHeader, StatusBadge } from "@/components/buyer-ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { orders } from "@/lib/mock-data";

export function HistoryPage() {
  const [period, setPeriod] = useState("all");

  const data = orders
    .filter((o) => o.status === "Completed")
    .filter((o) => period === "all" || o.date.includes(period));

  return (
    <AppShell>
      <PageHeader
        title="Order History"
        description="Your completed and closed group orders."
      />
      <div className="mb-5 flex items-center gap-2">
        <CalendarRange className="size-4 text-muted-foreground" />
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="h-11 w-48">
            <SelectValue placeholder="Period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All periods</SelectItem>
            <SelectItem value="Sep 2026">September 2026</SelectItem>
            <SelectItem value="Jul 2026">July 2026</SelectItem>
            <SelectItem value="Jun 2026">June 2026</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {data.length ? (
        <div className="space-y-3">
          {data.map((o) => (
            <article
              key={o.id}
              className="rounded-xl border border-border bg-card p-4 shadow-card sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5"
            >
              <div className="flex gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-lg">
                  {o.flag}
                </span>
                <div className="min-w-0">
                  <p className="font-display font-bold text-foreground">
                    {o.batch} · {o.country}
                  </p>
                  <p className="mt-1 truncate text-sm text-muted-foreground">{o.item}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {o.date} · {o.quantity} item{o.quantity > 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3 sm:mt-0 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                <div className="text-left sm:text-right">
                  <p className="text-xs text-muted-foreground">Final total</p>
                  <p className="font-bold text-foreground">{o.total}</p>
                </div>
                <div className="flex gap-2">
                  <StatusBadge status="Completed" />
                  <StatusBadge status="Paid" />
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No past orders here"
          description="Completed orders from this period will appear here."
        />
      )}
    </AppShell>
  );
}

export default HistoryPage;
