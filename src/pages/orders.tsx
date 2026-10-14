import { useState } from "react";
import { AppShell, EmptyState, OrderCard, PageHeader } from "@/components/buyer-ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { orders } from "@/lib/mock-data";

export function OrdersPage() {
  const [country, setCountry] = useState("all");
  const [status, setStatus] = useState("active");

  const data = orders.filter(
    (o) =>
      (country === "all" || o.country === country) &&
      (status === "all" || (status === "active" ? o.status !== "Completed" : o.status === status))
  );

  return (
    <AppShell>
      <PageHeader
        title="My Orders"
        description="Follow every order from checkout to completion."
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
            <SelectItem value="Ordered">Ordered</SelectItem>
            <SelectItem value="Arrived Warehouse">At warehouse</SelectItem>
            <SelectItem value="OTW Indonesia">OTW Indonesia</SelectItem>
            <SelectItem value="Completed">Completed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {data.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No orders found"
          description="Try changing the country or status filter."
        />
      )}
    </AppShell>
  );
}

export default OrdersPage;
