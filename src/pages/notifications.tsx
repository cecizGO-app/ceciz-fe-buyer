import { Link, useNavigate } from "react-router";
import {
  AlarmClock,
  ArrowLeft,
  Bell,
  Boxes,
  ChevronRight,
  FileText,
  Receipt,
  ShieldCheck,
  Truck,
  WalletCards,
} from "lucide-react";
import { AppShell, EmptyState, PageHeader } from "@/components/buyer-ui";
import { Button } from "@/components/ui/button";
import {
  useBuyerNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/hooks/use-buyer-queries";

function getNotificationIcon(type: string) {
  const t = type.toLowerCase();
  if (t.includes("tax")) return Receipt;
  if (t.includes("tracking") || t.includes("checkout") || t.includes("ship")) return Truck;
  if (t.includes("payment")) return WalletCards;
  if (t.includes("invoice")) return FileText;
  if (t.includes("order") || t.includes("batch")) return Boxes;
  if (t.includes("approv") || t.includes("account") || t.includes("buyer")) return ShieldCheck;
  if (t.includes("reminder") || t.includes("late") || t.includes("overdue") || t.includes("penalty")) {
    return AlarmClock;
  }
  return Bell;
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const { data: notifs = [], isLoading } = useBuyerNotificationsQuery();
  const markReadMutation = useMarkNotificationReadMutation();
  const markAllReadMutation = useMarkAllNotificationsReadMutation();

  const hasUnread = notifs.some((n) => n.unread);

  const handleOpenNotification = (n: { id: string; unread: boolean; targetPath?: string }) => {
    if (n.unread) {
      markReadMutation.mutate(n.id);
    }
    if (n.targetPath) {
      navigate(n.targetPath);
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
          hasUnread ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={markAllReadMutation.isPending}
              onClick={() => markAllReadMutation.mutate()}
              className="font-bold cursor-pointer"
            >
              Mark all read
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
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
            return (
              <article
                key={n.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenNotification(n)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleOpenNotification(n);
                  }
                }}
                className={`group relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-4 shadow-card transition cursor-pointer hover:border-primary/50 hover:shadow-md ${
                  n.unread ? "border-primary/40 bg-card" : "border-border"
                }`}
              >
                {n.unread && (
                  <span className="absolute right-4 top-4 size-2 rounded-full bg-alert ring-2 ring-background" />
                )}
                <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary-deep">
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0 pr-2">
                  <p className="font-semibold text-foreground group-hover:text-primary-deep transition-colors">
                    {n.title}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{n.detail}</p>
                  <p className="mt-2 text-xs font-medium text-muted-foreground">{n.time}</p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary-deep" />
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
