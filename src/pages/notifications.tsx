import { useState } from "react";
import { Link } from "react-router";
import { AlarmClock, ArrowLeft, Bell, FileText, Receipt, Truck, WalletCards } from "lucide-react";
import { AppShell, PageHeader } from "@/components/buyer-ui";
import { Button } from "@/components/ui/button";
import { notifications as initialNotifications } from "@/lib/mock-data";

const icons = {
  invoice: FileText,
  tracking: Truck,
  payment: WalletCards,
  tax: Receipt,
  late: AlarmClock,
};

export function NotificationsPage() {
  const [notifs, setNotifs] = useState(initialNotifications);

  const handleMarkAllRead = () => {
    setNotifs((prev) => prev.map((n) => ({ ...n, unread: false })));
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
        description="Important updates about your orders."
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={handleMarkAllRead}
            className="font-bold cursor-pointer"
          >
            Mark all read
          </Button>
        }
      />

      <div className="space-y-3">
        {notifs.map((n) => {
          const Icon = icons[n.type as keyof typeof icons] ?? Bell;
          return (
            <article
              key={n.title}
              className={`relative grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border bg-card p-4 shadow-card transition ${
                n.unread ? "border-primary/40 bg-card" : "border-border"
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
    </AppShell>
  );
}

export default NotificationsPage;
