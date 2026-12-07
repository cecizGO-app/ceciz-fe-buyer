import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { AlarmClock, ArrowLeft, Bell, FileText, Receipt, Truck, WalletCards } from "lucide-react";
import { AppShell, EmptyState, ErrorState, PageHeader } from "@/components/buyer-ui";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useBuyerNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  type NormalizedNotification,
} from "@/hooks/use-buyer-queries";

function getNotificationIcon(type: string) {
  const upper = type.toUpperCase();
  if (upper.startsWith("TAX")) return Receipt;
  if (upper.startsWith("TRACKING") || upper === "CHECKOUT_REMINDER") return Truck;
  if (upper.startsWith("PAYMENT")) return WalletCards;
  if (upper.includes("OVERDUE") || upper.includes("LATE")) return AlarmClock;
  if (upper.startsWith("INVOICE")) return FileText;
  return Bell;
}

function getNotificationTarget(n: NormalizedNotification): string | null {
  const upper = n.type.toUpperCase();
  if (upper.startsWith("TAX")) return "/invoices";
  if (upper.startsWith("PAYMENT") || upper.startsWith("INVOICE")) return "/payments";
  if (upper.startsWith("TRACKING") || upper === "CHECKOUT_REMINDER") return "/tracking";
  return null;
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const [readFilter, setReadFilter] = useState<"all" | "false" | "true">("all");
  const {
    data: notifs = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useBuyerNotificationsQuery(readFilter === "all" ? undefined : { is_read: readFilter });
  const markReadMutation = useMarkNotificationReadMutation();
  const markAllReadMutation = useMarkAllNotificationsReadMutation();

  const hasUnread = notifs.some((n) => n.unread);

  const handleNotificationClick = (n: NormalizedNotification) => {
    if (n.unread) {
      markReadMutation.mutate(n.id);
    }
    const target = getNotificationTarget(n);
    if (target) {
      navigate(target);
    }
  };

  return (
    <AppShell>
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2 font-bold">
        <Link to="/">
          <ArrowLeft className="size-4" />
          Back
        </Link>
      </Button>

      <PageHeader
        title="Notifications"
        description="Notifikasi terbaru seputar batch, invoice, verifikasi pembayaran, dan tracking dari Admin."
        action={
          <div className="flex items-center gap-2">
            <Select
              value={readFilter}
              onValueChange={(v) => setReadFilter(v as "all" | "false" | "true")}
            >
              <SelectTrigger className="h-9 w-36 bg-white text-xs font-semibold">
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua</SelectItem>
                <SelectItem value="false">Belum dibaca</SelectItem>
                <SelectItem value="true">Sudah dibaca</SelectItem>
              </SelectContent>
            </Select>
            {hasUnread && (
              <Button
                variant="ghost"
                size="sm"
                disabled={markAllReadMutation.isPending}
                onClick={() => markAllReadMutation.mutate()}
                className="font-bold cursor-pointer"
              >
                Mark all read
              </Button>
            )}
          </div>
        }
      />

      {isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-4"
            />
          ))}
        </div>
      ) : notifs.length > 0 ? (
        <div className="space-y-3">
          {notifs.map((n) => {
            const Icon = getNotificationIcon(n.type);
            const target = getNotificationTarget(n);
            return (
              <article
                key={n.id}
                onClick={() => handleNotificationClick(n)}
                className={`relative grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border bg-card p-4 shadow-card transition ${
                  n.unread || target
                    ? "border-primary/40 bg-card cursor-pointer hover:border-primary"
                    : "border-border"
                }`}
              >
                {n.unread && (
                  <span className="absolute right-4 top-4 size-2 rounded-full bg-alert ring-2 ring-background" />
                )}
                <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary-deep">
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0 pr-4">
                  <p className="font-semibold text-foreground">{n.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{n.detail}</p>
                  <p className="mt-2 text-xs font-medium text-muted-foreground">{n.time}</p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="Belum ada notifikasi"
          description="Update terbaru dari Admin seputar tagihan, pembayaran, dan pengiriman paketmu akan muncul di sini."
        />
      )}
    </AppShell>
  );
}

export default NotificationsPage;
