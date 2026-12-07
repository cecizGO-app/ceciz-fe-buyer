import { Link, useLocation } from "react-router";
import {
  AlertCircle,
  Bell,
  Boxes,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  FileText,
  History,
  Home,
  Menu,
  PackageCheck,
  ReceiptText,
  Search,
  Truck,
  UserRound,
  WalletCards,
} from "lucide-react";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useBuyer } from "@/context/buyer-context";
import { useUnreadNotificationsCountQuery } from "@/hooks/use-buyer-queries";
import { cn } from "@/lib/utils";
import type { OrderStatus, PaymentStatus } from "@/types";

const nav = [
  { label: "Home", to: "/", icon: Home },
  { label: "My Orders", to: "/orders", icon: Boxes },
  { label: "Tagihan Tax", to: "/invoices", icon: FileText },
  { label: "Tracking", to: "/tracking", icon: Truck },
  { label: "Payments", to: "/payments", icon: WalletCards },
  { label: "History", to: "/history", icon: History },
  { label: "Profile", to: "/profile", icon: UserRound },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const path = location.pathname;
  const { profile, hasBackendSession } = useBuyer();
  const { data: unreadCount = 0 } = useUnreadNotificationsCountQuery(hasBackendSession);

  const initials = (profile.name || profile.email || "B")
    .trim()
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-background pb-24 text-foreground transition-colors duration-200 lg:pb-0">
      {/* Desktop Sidebar (Fixed Left) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-card px-5 py-6 lg:flex lg:flex-col shadow-xs transition-colors duration-200">
        <div className="flex items-center justify-center pb-3">
          <Brand />
        </div>
        <nav className="mt-5 space-y-1.5">
          {nav.map(({ label, to, icon: Icon }) => {
            const active = to === "/" ? path === "/" || path === "/dashboard" : path.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex h-12 items-center gap-3.5 rounded-xl px-3.5 text-sm font-bold transition-all",
                  active
                    ? "bg-[#E2ECF9] text-primary-deep border border-[#ADC9EE] shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className={cn("size-5", active ? "text-primary" : "text-muted-foreground")} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-2xl border border-border bg-cream/40 p-4 text-xs">
          <p className="font-bold text-cream-foreground text-sm">Butuh Bantuan CS?</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Tim CS CECIZ GO siap membantu seputar pesanan dan pembayaran kamu.
          </p>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="mt-3 w-full border-border bg-card text-foreground font-bold hover:bg-muted text-xs h-9 cursor-pointer"
          >
            <Link to="/profile">Kontak CS</Link>
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur-xl transition-colors duration-200">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="lg:hidden flex items-center">
              <Brand compact />
            </div>
            <div className="hidden lg:flex items-center gap-3">
              <span className="inline-flex items-center rounded-full border border-border bg-primary-soft px-3.5 py-1 text-xs font-bold text-foreground">
                Buyer Portal
              </span>
              {profile.selectedGo && (
                <span className="inline-flex items-center rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                  {profile.selectedGo}
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="relative text-foreground hover:bg-muted size-9 rounded-xl cursor-pointer"
                aria-label="Notifications"
              >
                <Link to="/notifications">
                  <Bell className="size-4.5" />
                  {unreadCount > 0 && (
                    <span className="absolute right-2 top-2 size-2 rounded-full bg-[#E53E3E] ring-2 ring-card" />
                  )}
                </Link>
              </Button>

              <Link
                to="/profile"
                className="grid size-9 place-items-center overflow-hidden rounded-xl bg-cream text-xs font-extrabold text-cream-foreground transition-transform hover:scale-105 border border-border shadow-xs"
              >
                {profile.image ? (
                  <img
                    src={profile.image}
                    alt={profile.name || "Profile"}
                    className="size-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  initials
                )}
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {profile.approvalStatus === "PENDING" && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F6D28A] bg-[#FFF2D6] px-4 py-3 text-xs text-[#7A4F00]">
              <div className="flex items-center gap-2.5">
                <Clock3 className="size-4 shrink-0" />
                <span>
                  Akun kamu berstatus <strong>Pending Approval</strong>. Pesanan PO baru akan aktif
                  setelah Admin memverifikasi ID LINE & Group LINE kamu.
                </span>
              </div>
              <Link to="/profile" className="font-bold underline hover:no-underline">
                Cek Status di Profile
              </Link>
            </div>
          )}

          {profile.approvalStatus === "REJECTED" && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F6B8B8] bg-[#FDE3E3] px-4 py-3 text-xs text-[#9B2C2C]">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="size-4 shrink-0" />
                <span>
                  Pengajuan akun ditolak
                  {profile.approvalRejectReason ? `: ${profile.approvalRejectReason}` : "."} Perbarui
                  ID LINE & Group LINE untuk mengajukan ulang.
                </span>
              </div>
              <Link to="/profile" className="font-bold underline hover:no-underline">
                Perbarui Profil
              </Link>
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E3EAF4] bg-[#FFFFFF]/95 px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_25px_rgba(41,69,106,0.06)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {nav
            .slice(0, 4)
            .concat(nav.slice(6))
            .map(({ label, to, icon: Icon }) => {
              const short =
                label === "My Orders" ? "Orders" : label === "Tagihan Tax" ? "Tax" : label;
              const active = to === "/" ? path === "/" || path === "/dashboard" : path.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  aria-label={label}
                  className={cn(
                    "flex min-w-0 flex-col items-center gap-1 py-1 text-[10px] font-semibold transition-colors",
                    active ? "text-[#1E3A66]" : "text-[#5B6B85]"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-8 place-items-center rounded-xl transition-colors",
                      active && "bg-[#E2ECF9] text-[#1E3A66] font-bold"
                    )}
                  >
                    <Icon className="size-4.5" />
                  </span>
                  <span className="truncate">{short}</span>
                </Link>
              );
            })}
        </div>
      </nav>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-[#1E3A66] sm:text-3xl">{title}</h1>
        {description && (
          <p className="mt-1.5 text-sm leading-relaxed text-[#5B6B85]">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

const statusStyles: Record<string, string> = {
  // Paid / Approved / Done
  Paid: "bg-[#DDF4E8] text-[#1E6B4A] border border-[#B7E4CD]",
  Approved: "bg-[#DDF4E8] text-[#1E6B4A] border border-[#B7E4CD]",
  Ready: "bg-[#DDF4E8] text-[#1E6B4A] border border-[#B7E4CD]",
  Completed: "bg-[#DDF4E8] text-[#1E6B4A] border border-[#B7E4CD]",

  // Pending / Arrived / Bisa di CO
  Pending: "bg-[#FFF2D6] text-[#7A4F00] border border-[#F6D28A]",
  "Pending Verification": "bg-[#FFF2D6] text-[#7A4F00] border border-[#F6D28A]",
  "Arrived WH Luar": "bg-[#FFF2D6] text-[#7A4F00] border border-[#F6D28A]",
  "Arrived Warehouse": "bg-[#FFF2D6] text-[#7A4F00] border border-[#F6D28A]",
  "Arrived Indonesia": "bg-[#FFF2D6] text-[#7A4F00] border border-[#F6D28A]",
  "Bisa di CO": "bg-[#DDF4E8] text-[#1E6B4A] border border-[#B7E4CD]",

  // Active / In transit
  Ordered: "bg-[#E2ECF9] text-[#29456A] border border-[#ADC9EE]",
  "On Seller Hand": "bg-[#E2ECF9] text-[#29456A] border border-[#ADC9EE]",
  "OTW Indonesia": "bg-[#E2ECF9] text-[#29456A] border border-[#ADC9EE]",
  Open: "bg-[#E2ECF9] text-[#29456A] border border-[#ADC9EE]",

  // Unpaid / Rejected / Overdue / Cancelled
  Unpaid: "bg-[#FDE3E3] text-[#9B2C2C] border border-[#F6B8B8]",
  Overdue: "bg-[#FDE3E3] text-[#9B2C2C] border border-[#F6B8B8]",
  Rejected: "bg-[#FDE3E3] text-[#9B2C2C] border border-[#F6B8B8]",
  Cancelled: "bg-[#FDE3E3] text-[#9B2C2C] border border-[#F6B8B8]",

  // Neutral / Price Pending
  "Price Pending": "bg-[#EEF1F6] text-[#4A5A74] border border-[#D5DCE8]",
  Neutral: "bg-[#EEF1F6] text-[#4A5A74] border border-[#D5DCE8]",
};

export function StatusBadge({
  status,
  className,
}: {
  status: OrderStatus | PaymentStatus | string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold leading-normal transition-colors",
        statusStyles[status] ?? "bg-[#EEF1F6] text-[#4A5A74] border border-[#D5DCE8]",
        className
      )}
    >
      {status}
    </span>
  );
}

export function OrderCard({
  order,
}: {
  order: {
    id: string;
    batch: string;
    country: string;
    flag: string;
    item: string;
    date: string;
    quantity: number;
    status: OrderStatus;
    payment: PaymentStatus;
    total: string;
  };
}) {
  return (
    <Link
      to={`/orders/${order.id}`}
      className="group block rounded-xl border border-[#E3EAF4] bg-[#FFFFFF] p-4 shadow-[0_2px_8px_rgba(41,69,106,0.08)] transition hover:-translate-y-0.5 hover:border-[#3F6FB5]/40 hover:shadow-[0_10px_35px_rgba(63,111,181,0.13)] sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg">{order.flag}</span>
            <span className="text-base font-bold text-[#1E3A66]">{order.batch}</span>
          </div>
          <p className="mt-2 line-clamp-2 text-sm font-medium text-[#1E3A66]">{order.item}</p>
        </div>
        <ChevronRight className="mt-1 size-4 shrink-0 text-[#5B6B85] transition-transform group-hover:translate-x-0.5" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E3EAF4] pt-3 text-xs">
        <div>
          <p className="text-[#5B6B85]">Order date</p>
          <p className="mt-1 font-semibold text-[#1E3A66]">{order.date}</p>
        </div>
        <div>
          <p className="text-[#5B6B85]">Total</p>
          <p className="mt-1 font-bold text-[#1E3A66]">{order.total}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <StatusBadge status={order.status} />
        <StatusBadge status={order.payment} />
      </div>
    </Link>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#CCDEF4] bg-[#FFFFFF]/60 px-6 py-12 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#E2ECF9] text-[#1E3A66]">
        <Search className="size-5" />
      </span>
      <h3 className="mt-4 text-base font-bold text-[#1E3A66]">{title}</h3>
      <p className="mx-auto mt-1 max-w-xs text-sm text-[#5B6B85]">{description}</p>
    </div>
  );
}

export function ErrorState({
  title = "Gagal memuat data",
  message = "Terjadi kesalahan saat mengambil data dari server.",
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#F6B8B8] bg-[#FDE3E3]/60 px-6 py-8 text-center"
    >
      <p className="text-base font-bold text-[#9B2C2C]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#9B2C2C]/90">{message}</p>
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-4 border-[#F6B8B8] bg-white font-bold text-[#9B2C2C] hover:bg-[#FFF5F5] cursor-pointer"
        >
          Coba Lagi
        </Button>
      )}
    </div>
  );
}

export function SummaryIcon({
  type,
}: {
  type: "orders" | "payment" | "shipment" | "updates";
}) {
  const M = {
    orders: Boxes,
    payment: CircleDollarSign,
    shipment: PackageCheck,
    updates: Bell,
  };
  const Icon = M[type];
  return (
    <span className="grid size-12 place-items-center rounded-2xl bg-[#E2ECF9] text-[#3F6FB5] shadow-2xs">
      <Icon className="size-6" />
    </span>
  );
}

export function InvoiceIcon() {
  return <ReceiptText className="size-5 text-[#1E3A66]" />;
}

export function MobileMenuIcon() {
  return <Menu className="size-5 text-[#1E3A66]" />;
}
