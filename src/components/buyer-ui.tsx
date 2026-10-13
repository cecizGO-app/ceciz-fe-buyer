import { Link, useLocation } from "react-router";
import {
  Bell,
  Boxes,
  ChevronRight,
  CircleDollarSign,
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
import { cn } from "@/lib/utils";
import type { OrderStatus, PaymentStatus } from "@/lib/mock-data";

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

  return (
    <div className="min-h-screen bg-[#F7FAFE] pb-24 lg:pb-0 text-[#1E3A66]">
      {/* Desktop Sidebar (Fixed Left) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[#E3EAF4] bg-[#FFFFFF] px-5 py-6 lg:flex lg:flex-col shadow-xs">
        <div className="flex items-center justify-start pb-2">
          <Brand />
        </div>
        <nav className="mt-6 space-y-1.5">
          {nav.map(({ label, to, icon: Icon }) => {
            const active = to === "/" ? path === "/" || path === "/dashboard" : path.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex h-12 items-center gap-3.5 rounded-xl px-3.5 text-sm font-bold transition-all",
                  active
                    ? "bg-[#E2ECF9] text-[#1E3A66] border border-[#ADC9EE] shadow-xs"
                    : "text-[#5B6B85] hover:bg-[#F7FAFE] hover:text-[#1E3A66]"
                )}
              >
                <Icon className={cn("size-5", active ? "text-[#3F6FB5]" : "text-[#5B6B85]")} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-2xl border border-[#CCDEF4] bg-[#FFF2D6]/40 p-4 text-xs">
          <p className="font-bold text-[#7A4F00] text-sm">Butuh Bantuan CS?</p>
          <p className="mt-1 text-xs leading-relaxed text-[#5B6B85]">
            Tim CS CECIZ GO siap membantu seputar pesanan dan pembayaran kamu.
          </p>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="mt-3 w-full border-[#CCDEF4] bg-[#FFFFFF] text-[#1E3A66] font-bold hover:bg-[#F7FAFE] text-xs h-9 cursor-pointer"
          >
            <Link to="/profile">Kontak CS</Link>
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-[#E3EAF4] bg-[#FFFFFF]/90 backdrop-blur-xl">
          <div className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <div className="lg:hidden">
              <Brand compact />
            </div>
            <div className="hidden lg:flex items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#ADC9EE] bg-[#EBF3FC] px-3.5 py-1 text-xs font-bold text-[#1E3A66] shadow-xs">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#3F6FB5] opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-[#3F6FB5]" />
                </span>
                <span>House of K-Pop GO ♡</span>
                <span className="text-[#86B0E6]">·</span>
                <span className="text-[#3F6FB5] font-semibold">Buyer Hub</span>
              </div>
              <span className="text-xs font-medium text-[#5B6B85] hidden xl:inline">
                ✨ Dashboard pesanan, tagihan tax & tracking paketmu
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="relative text-[#1E3A66] hover:bg-[#EEF1F6] size-9.5 rounded-xl cursor-pointer"
                aria-label="Notifications"
              >
                <Link to="/notifications">
                  <Bell className="size-5" />
                  <span className="absolute right-2 top-2 size-2 rounded-full bg-[#E53E3E] ring-2 ring-white" />
                </Link>
              </Button>
              <Link
                to="/profile"
                className="grid size-9.5 place-items-center rounded-xl bg-[#FFF2D6] text-xs font-extrabold text-[#7A4F00] transition-transform hover:scale-105 border border-[#F6D28A] shadow-xs"
              >
                NA
              </Link>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation (5 items) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E3EAF4] bg-[#FFFFFF]/95 px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_25px_rgba(41,69,106,0.06)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {nav
            .slice(0, 4)
            .concat(nav.slice(6))
            .map(({ label, to, icon: Icon }) => {
              const short = label === "My Orders" ? "Orders" : label === "Tagihan Tax" ? "Tax" : label;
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
  // Paid / Approved (#DDF4E8, teks #1E6B4A, border #B7E4CD)
  Paid: "bg-[#DDF4E8] text-[#1E6B4A] border border-[#B7E4CD]",
  Approved: "bg-[#DDF4E8] text-[#1E6B4A] border border-[#B7E4CD]",
  Ready: "bg-[#DDF4E8] text-[#1E6B4A] border border-[#B7E4CD]",
  Completed: "bg-[#DDF4E8] text-[#1E6B4A] border border-[#B7E4CD]",

  // Pending / Arrived (#FFF2D6, teks #7A4F00, border #F6D28A)
  Pending: "bg-[#FFF2D6] text-[#7A4F00] border border-[#F6D28A]",
  "Pending Verification": "bg-[#FFF2D6] text-[#7A4F00] border border-[#F6D28A]",
  "Arrived Warehouse": "bg-[#FFF2D6] text-[#7A4F00] border border-[#F6D28A]",
  "Arrived Indonesia": "bg-[#FFF2D6] text-[#7A4F00] border border-[#F6D28A]",

  // OTW / Ordered (#E2ECF9, teks #29456A, border #ADC9EE)
  Ordered: "bg-[#E2ECF9] text-[#29456A] border border-[#ADC9EE]",
  "OTW Indonesia": "bg-[#E2ECF9] text-[#29456A] border border-[#ADC9EE]",
  Open: "bg-[#E2ECF9] text-[#29456A] border border-[#ADC9EE]",

  // Unpaid / Rejected (#FDE3E3, teks #9B2C2C, border #F6B8B8)
  Unpaid: "bg-[#FDE3E3] text-[#9B2C2C] border border-[#F6B8B8]",
  Overdue: "bg-[#FDE3E3] text-[#9B2C2C] border border-[#F6B8B8]",
  Rejected: "bg-[#FDE3E3] text-[#9B2C2C] border border-[#F6B8B8]",

  // Neutral (#EEF1F6, teks #4A5A74, border #D5DCE8)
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
