import { useState } from "react";
import { AppShell, EmptyState, ErrorState, OrderCard, PageHeader } from "@/components/buyer-ui";
import { OpenBatchesSection } from "@/components/open-batches-section";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  mergeOrderWithTracking,
  useBuyerOrdersQuery,
  useBuyerTrackingQuery,
} from "@/hooks/use-buyer-queries";

export function OrdersPage() {
  const [country, setCountry] = useState("all");
  const [status, setStatus] = useState("active");

  const {
    data: orders = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useBuyerOrdersQuery();
  const { data: trackingList = [] } = useBuyerTrackingQuery();

  const trackingByBatch = new Map(trackingList.map((t) => [t.batchId, t]));
  const enrichedOrders = orders.map((o) => mergeOrderWithTracking(o, trackingByBatch));

  const data = enrichedOrders.filter(
    (o) =>
      (country === "all" || o.country === country) &&
      (status === "all" ||
        (status === "active"
          ? o.status !== "Completed" && o.status !== "Cancelled"
          : o.status === status))
  );

  return (
    <AppShell>
      <PageHeader
        title="My Orders"
        description="Daftar seluruh pesanan group order kamu dari database CECIZ GO."
      />
      <div className="mb-5 grid grid-cols-2 gap-2 sm:flex">
        <Select value={country} onValueChange={setCountry}>
          <SelectTrigger className="h-11 sm:w-44">
            <SelectValue placeholder="Country" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All countries</SelectItem>
            {["China", "Korea", "Japan", "Thailand", "Indonesia"].map((x) => (
              <SelectItem key={x} value={x}>
                {x}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-11 sm:w-48">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active orders</SelectItem>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="Ordered">PO / Ordered</SelectItem>
            <SelectItem value="On Seller Hand">On Seller Hand</SelectItem>
            <SelectItem value="Arrived WH Luar">Arrived WH Luar</SelectItem>
            <SelectItem value="OTW Indonesia">OTW Indonesia</SelectItem>
            <SelectItem value="Arrived Indonesia">Arrived WH INA</SelectItem>
            <SelectItem value="Bisa di CO">Bisa di CO</SelectItem>
            <SelectItem value="Completed">Completed</SelectItem>
            <SelectItem value="Cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : isLoading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-40 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-5"
            />
          ))}
        </div>
      ) : data.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Belum ada pesanan pada filter ini"
          description="Pesanan yang kamu buat atau diubah filternya akan muncul di sini."
        />
      )}

      <OpenBatchesSection />
    </AppShell>
  );
}

export default OrdersPage;
