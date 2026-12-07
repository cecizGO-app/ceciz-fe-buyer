import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiFetch,
  formatDateShort,
  formatDateTimeWib,
  formatRupiah,
  getCountryMeta,
  wibDateStringToIso,
  getTodayWibDateString,
  type StandardApiResponse,
} from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import type { BackendCheckoutLinks } from "@/lib/checkout";
import {
  TRACKING_STAGES,
  type ApprovalStatusType,
  type BackendOrderStatus,
  type BackendTrackingStatus,
  type Bill,
  type BillBreakdownRow,
  type LineGroupType,
  type OrderStatus,
  type PaymentMethodType,
  type PaymentStatus,
  type RoleType,
  type VerificationStatusType,
} from "@/types";

export const buyerQueryKeys = {
  session: ["auth", "session"] as const,
  profile: ["buyer", "me"] as const,
  batches: (params?: { page?: number; limit?: number; country_code?: string }) =>
    ["buyer", "batches", params] as const,
  batchDetail: (id: string) => ["buyer", "batches", id] as const,
  orders: (params?: { page?: number; limit?: number; status?: string }) =>
    ["buyer", "orders", params] as const,
  orderDetail: (id: string) => ["buyer", "orders", id] as const,
  invoices: (params?: { page?: number; limit?: number; status?: string; batch_id?: string }) =>
    ["buyer", "invoices", params] as const,
  invoiceDetail: (id: string) => ["buyer", "invoices", id] as const,
  invoicePayments: (id: string) => ["buyer", "invoices", id, "payments"] as const,
  taxes: (params?: { page?: number; limit?: number; status?: string }) =>
    ["buyer", "taxes", params] as const,
  taxDetail: (id: string) => ["buyer", "taxes", id] as const,
  taxPayments: (id: string) => ["buyer", "taxes", id, "payments"] as const,
  tracking: (params?: { page?: number; limit?: number }) =>
    ["buyer", "tracking", params] as const,
  trackingDetail: (id: string) => ["buyer", "tracking", id] as const,
  notifications: (params?: { page?: number; limit?: number; is_read?: string }) =>
    ["buyer", "notifications", params] as const,
  unreadCount: ["buyer", "notifications", "unread-count"] as const,
  historyBatches: (params?: { page?: number; limit?: number }) =>
    ["buyer", "history", "batches", params] as const,
  historyPayments: (params?: { page?: number; limit?: number }) =>
    ["buyer", "history", "payments", params] as const,
  faq: ["content", "faq"] as const,
  csContact: ["content", "cs-contact"] as const,
};

function extractList<T = Record<string, unknown>>(
  res: unknown,
  candidateKeys: string[] = []
): T[] {
  if (!res) return [];
  if (Array.isArray(res)) return res as T[];

  const obj = res as Record<string, unknown>;
  const data = obj.data;

  if (Array.isArray(data)) return data as T[];

  if (data && typeof data === "object") {
    const dataObj = data as Record<string, unknown>;
    for (const key of [...candidateKeys, "items", "rows", "results", "list", "data"]) {
      if (Array.isArray(dataObj[key])) {
        return dataObj[key] as T[];
      }
    }
  }

  for (const key of candidateKeys) {
    if (Array.isArray(obj[key])) {
      return obj[key] as T[];
    }
  }

  return [];
}

// ============================================================================
// 1. AUTHENTICATION HOOKS (/api/auth/*)
// ============================================================================

export interface AuthSessionData {
  user?: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
    role?: RoleType;
    isActive?: boolean;
    isOnboarded?: boolean;
    approvalStatus?: ApprovalStatusType;
  };
  session?: {
    id: string;
    userId: string;
    expiresAt: string;
  };
}

export function useAuthSessionQuery(enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.session,
    queryFn: async () => {
      try {
        const res = await apiFetch<AuthSessionData | StandardApiResponse<AuthSessionData>>(
          "/api/auth/get-session"
        );
        if (res && typeof res === "object" && "data" in res && res.data?.user) {
          return res.data;
        }
        if (res && typeof res === "object" && "user" in res && res.user) {
          return res as AuthSessionData;
        }
        return null;
      } catch {
        return null;
      }
    },
    enabled,
    retry: false,
    staleTime: 1000 * 30,
  });
}

export function useSignInGoogleMutation() {
  return useMutation<{ ok: boolean }, Error, string | undefined>({
    mutationFn: async (callbackPath?: string) => {
      const targetPath = callbackPath || "/?auth_callback=google";
      const callbackURL = `${window.location.origin}${
        targetPath.startsWith("/") ? targetPath : `/${targetPath}`
      }`;

      const isLocalhost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname === "[::1]";

      if (isLocalhost) {
        window.location.assign("/ceciz-go-login");
        return { ok: true };
      }

      const data = await apiFetch<{ url?: string; data?: { url?: string } }>(
        "/api/auth/sign-in/social",
        {
          method: "POST",
          body: JSON.stringify({
            provider: "google",
            callbackURL,
            disableRedirect: true,
          }),
        }
      );

      const redirectUrl = data?.url || data?.data?.url;
      if (!redirectUrl) {
        throw new Error("URL Google OAuth tidak ditemukan dari server.");
      }

      const urlObj = new URL(redirectUrl);
      urlObj.searchParams.set("prompt", "select_account");
      window.location.assign(urlObj.toString());
      return { ok: true };
    },
  });
}

export function useSignOutMutation() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, void>({
    mutationFn: async () => {
      try {
        await authClient.signOut({});
      } catch {
        await apiFetch("/api/auth/sign-out", { method: "POST" });
      }
    },
    onSettled: () => {
      queryClient.clear();
    },
  });
}

// ============================================================================
// 2. BUYER PROFILE & ONBOARDING (/api/v1/buyer/me)
// ============================================================================

export interface BackendBuyerProfile {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  contact?: string | null;
  idLine?: string | null;
  lineGroup?: LineGroupType | null;
  address?: string | null;
  isOnboarded: boolean;
  approvalStatus: ApprovalStatusType;
  approvalRejectReason?: string | null;
  approvalSubmittedAt?: string | null;
  approvedAt?: string | null;
  role: RoleType;
  createdAt?: string;
}

export function useBuyerProfileQuery(enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.profile,
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<BackendBuyerProfile>>("/api/v1/buyer/me");
      if (!res?.data) {
        throw new Error("Data profil buyer tidak tersedia.");
      }
      return res.data;
    },
    enabled,
    retry: false,
    staleTime: 1000 * 30,
  });
}

export interface UpdateBuyerProfilePayload {
  name?: string;
  contact?: string | null;
  idLine?: string | null;
  lineGroup?: LineGroupType | null;
  address?: string | null;
}

export function useUpdateBuyerProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateBuyerProfilePayload) => {
      const body: Record<string, unknown> = {};
      if (payload.name !== undefined && payload.name.trim() !== "") {
        body.name = payload.name.trim();
      }
      if (payload.contact !== undefined) body.contact = payload.contact;
      if (payload.idLine !== undefined) body.idLine = payload.idLine;
      if (payload.lineGroup !== undefined) body.lineGroup = payload.lineGroup;
      if (payload.address !== undefined) body.address = payload.address;

      const res = await apiFetch<StandardApiResponse<BackendBuyerProfile>>("/api/v1/buyer/me", {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      return res.data;
    },
    onSuccess: (updated) => {
      if (updated) {
        queryClient.setQueryData(buyerQueryKeys.profile, updated);
      }
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.profile });
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.session });
    },
  });
}

export function useCompleteOnboardingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      return apiFetch<StandardApiResponse<{ id: string; isOnboarded: boolean }>>(
        "/api/v1/buyer/me/onboarding",
        {
          method: "PATCH",
        }
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.profile });
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.session });
    },
  });
}

// ============================================================================
// 3. BUYER BATCHES & ORDERS (/api/v1/buyer/batches & /api/v1/buyer/orders)
// ============================================================================

export interface NormalizedBatchItem {
  id: string;
  description: string;
  pcs: number;
  hargaPerBuyer: number | null;
  hargaJualPerBuyer: number | null;
  isMine: boolean;
  buyerName: string | null;
}

export interface NormalizedBatch {
  id: string;
  code: string;
  countryCode: string;
  country: string;
  flag: string;
  title: string;
  description: string;
  batchDate: string;
  status: string;
  priceStatus: "PENDING" | "AVAILABLE";
  priceLabel: string | null;
  canOrder: boolean;
  items: NormalizedBatchItem[];
  trackingStatus: BackendTrackingStatus | null;
}

export function normalizeBackendBatch(raw: Record<string, unknown>): NormalizedBatch {
  const countryCode = String(raw.country_code || raw.countryCode || "KR");
  const meta = getCountryMeta(countryCode);
  const batchNumber = raw.batch_number ?? raw.batchNumber;
  const code = String(
    raw.batchCode ||
      raw.batch_code ||
      raw.code ||
      (batchNumber ? `${meta.code}-${String(batchNumber).padStart(3, "0")}` : raw.id || "BATCH")
  );
  const status = String(raw.status || "OPEN").toUpperCase();
  const priceStatus =
    String(raw.price_status || raw.priceStatus || "AVAILABLE").toUpperCase() === "PENDING"
      ? "PENDING"
      : "AVAILABLE";
  const rawItems = Array.isArray(raw.item_detail)
    ? (raw.item_detail as Record<string, unknown>[])
    : [];
  const trackingObj =
    raw.tracking && typeof raw.tracking === "object"
      ? (raw.tracking as Record<string, unknown>)
      : null;

  return {
    id: String(raw.id || code),
    code,
    countryCode: meta.code,
    country: meta.country,
    flag: meta.flag,
    title: String(raw.title || `Group Order ${code}`),
    description: String(raw.description || `Batch pre-order ${meta.country}`),
    batchDate: formatDateShort(String(raw.batch_date || raw.batchDate || "")),
    status,
    priceStatus,
    priceLabel: raw.price_label ? String(raw.price_label) : null,
    canOrder: raw.can_order !== undefined ? Boolean(raw.can_order) : status === "OPEN",
    items: rawItems.map((it, idx) => {
      const isMine = Boolean(it.is_mine);
      return {
        id: String(it.id || `item-${idx}`),
        description: String(it.description || "Item"),
        pcs: Number(it.pcs || 1),
        hargaPerBuyer:
          it.harga_per_buyer !== null && it.harga_per_buyer !== undefined
            ? Number(it.harga_per_buyer)
            : null,
        hargaJualPerBuyer:
          it.harga_jual_per_buyer !== null && it.harga_jual_per_buyer !== undefined
            ? Number(it.harga_jual_per_buyer)
            : null,
        isMine,
        // Privacy guard: never surface another buyer's name even if fallback were ever attempted
        buyerName: isMine && it.buyer_name ? String(it.buyer_name) : null,
      };
    }),
    trackingStatus: trackingObj?.status
      ? (String(trackingObj.status).toUpperCase() as BackendTrackingStatus)
      : null,
  };
}

export function mapTrackingStatusToOrderStatus(rawStatus?: string | null): OrderStatus {
  const s = (rawStatus || "").toUpperCase();
  if (s === "DONE" || s === "COMPLETED") return "Completed";
  if (s === "BISA_DI_CO") return "Bisa di CO";
  if (s === "ARRIVED_WH_INA") return "Arrived Indonesia";
  if (s === "OTW_INA") return "OTW Indonesia";
  if (s === "ARRIVED_WH_LUAR") return "Arrived WH Luar";
  if (s === "ON_SELLER_HAND") return "On Seller Hand";
  if (s === "CANCELLED") return "Cancelled";
  if (s === "OPEN") return "Open";
  return "Ordered";
}

export function mapTrackingStageIndex(rawStatus?: string | null): number {
  const s = (rawStatus || "").toUpperCase();
  const idx = TRACKING_STAGES.findIndex((stage) => stage.key === s);
  return idx >= 0 ? idx : 0;
}

export function mapInvoicePaymentStatus(
  rawStatus?: string | null,
  available = true
): PaymentStatus {
  if (!available) return "Price Pending";
  const s = (rawStatus || "").toUpperCase();
  if (s === "PAID" || s === "APPROVED") return "Paid";
  if (s === "AWAITING_VERIFICATION" || s === "PENDING" || s === "PENDING_VERIFICATION") {
    return "Pending Verification";
  }
  if (s === "OVERDUE") return "Overdue";
  return "Unpaid";
}

export interface NormalizedOrderItemDetail {
  itemName: string;
  qty: number;
  hargaPerBuyer: number;
}

export interface NormalizedOrder {
  id: string;
  batchId: string;
  batch: string;
  country: string;
  flag: string;
  item: string;
  itemDetail: NormalizedOrderItemDetail[];
  date: string;
  updatedAt: string;
  quantity: number;
  orderStatus: BackendOrderStatus;
  status: OrderStatus;
  rawTrackingStatus: BackendTrackingStatus;
  stageIndex: number;
  payment: PaymentStatus;
  rawInvoiceStatus: string;
  totalAmountNumber: number;
  total: string;
  deadlinePayment: string;
  invoice: string;
  invoiceId: string;
  whName: string;
  boxNo: string | null;
  notes: string | null;
  resi: string[];
  checkoutLinks: BackendCheckoutLinks | null;
}

export function normalizeBackendOrder(raw: Record<string, unknown>): NormalizedOrder {
  const batchObj = (raw.batch as Record<string, unknown>) || {};
  const invoiceSummary =
    (raw.invoice_summary as Record<string, unknown>) ||
    (raw.invoice as Record<string, unknown>) ||
    null;

  const countryCode = String(
    raw.country_code || raw.countryCode || batchObj.countryCode || batchObj.country_code || "KR"
  );
  const meta = getCountryMeta(countryCode);
  const batchNumber = batchObj.batchNumber ?? batchObj.batch_number ?? raw.batchNumber ?? raw.batch_number;
  const batchCode = String(
    raw.batchCode ||
      raw.batch_code ||
      batchObj.code ||
      (batchNumber ? `${meta.code}-${String(batchNumber).padStart(3, "0")}` : raw.id || "BATCH")
  );

  const rawOrderStatus = String(
    raw.order_status || raw.orderStatus || "CONFIRMED"
  ).toUpperCase() as BackendOrderStatus;

  const rawTrackingStatus = String(
    raw.tracking_status || raw.trackingStatus || "PO"
  ).toUpperCase() as BackendTrackingStatus;

  const rawInvoiceStatus = String(
    invoiceSummary?.invoiceStatus ||
      invoiceSummary?.invoice_status ||
      raw.invoice_status ||
      raw.invoiceStatus ||
      "UNPAID"
  ).toUpperCase();

  const totalAmount = Number(
    invoiceSummary?.total_amount ??
      invoiceSummary?.totalAmount ??
      raw.total_amount ??
      raw.totalAmount ??
      0
  );

  const rawDetailArr = Array.isArray(invoiceSummary?.itemDetail)
    ? (invoiceSummary.itemDetail as Record<string, unknown>[])
    : [];

  const itemDetail: NormalizedOrderItemDetail[] = rawDetailArr.map((it) => ({
    itemName: String(it.item_name || it.description || "Item"),
    qty: Number(it.qty || 1),
    hargaPerBuyer: Number(it.harga_per_buyer || 0),
  }));

  const itemDesc =
    itemDetail.length > 0
      ? itemDetail.map((d) => `${d.itemName} (${d.qty} pcs)`).join(", ")
      : String(
          raw.description ||
            batchObj.title ||
            batchObj.description ||
            `Pesanan Batch ${batchCode}`
        );

  const rawResi = raw.resi_number ?? raw.resiNumber;
  const resiList = Array.isArray(rawResi)
    ? rawResi.map(String)
    : rawResi
      ? [String(rawResi)]
      : [];

  const checkoutLinks =
    raw.checkout_links && typeof raw.checkout_links === "object"
      ? (raw.checkout_links as BackendCheckoutLinks)
      : null;

  const invoiceId = String(
    invoiceSummary?.id || raw.invoice_id || raw.invoiceId || ""
  );

  const hasTrackingField = Boolean(raw.tracking_status || raw.trackingStatus);
  const displayStatus: OrderStatus =
    rawOrderStatus === "CANCELLED"
      ? "Cancelled"
      : hasTrackingField
        ? mapTrackingStatusToOrderStatus(rawTrackingStatus)
        : "Ordered";

  return {
    id: String(raw.id || batchCode),
    batchId: String(raw.batch_id || raw.batchId || batchObj.id || ""),
    batch: batchCode,
    country: meta.country,
    flag: meta.flag,
    item: itemDesc,
    itemDetail,
    date: formatDateShort(String(raw.created_at || raw.createdAt || batchObj.batchDate || "")),
    updatedAt: formatDateTimeWib(String(raw.updated_at || raw.updatedAt || raw.created_at || "")),
    quantity: Number(raw.item_qty ?? raw.itemQty ?? 1),
    orderStatus: rawOrderStatus,
    status: displayStatus,
    rawTrackingStatus,
    stageIndex: mapTrackingStageIndex(rawTrackingStatus),
    payment: mapInvoicePaymentStatus(rawInvoiceStatus),
    rawInvoiceStatus,
    totalAmountNumber: totalAmount,
    total: formatRupiah(totalAmount),
    deadlinePayment: formatDateShort(
      String(invoiceSummary?.deadlinePayment || raw.deadline_payment || "")
    ),
    invoice: invoiceId ? `INV-${invoiceId.slice(-6).toUpperCase()}` : "-",
    invoiceId,
    whName: String(raw.wh_name || raw.whName || `${meta.country} Warehouse`),
    boxNo: raw.box_no ? String(raw.box_no) : null,
    notes: raw.notes ? String(raw.notes) : null,
    resi: resiList,
    checkoutLinks,
  };
}

export function useBuyerBatchesQuery(
  params?: { page?: number; limit?: number; country_code?: string },
  enabled = true
) {
  return useQuery({
    queryKey: buyerQueryKeys.batches(params),
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params?.page) search.set("page", String(params.page));
      if (params?.limit) search.set("limit", String(params.limit));
      if (params?.country_code) search.set("country_code", params.country_code);
      const qs = search.toString();
      const res = await apiFetch<unknown>(`/api/v1/buyer/batches${qs ? `?${qs}` : ""}`);
      return extractList<Record<string, unknown>>(res, ["batches"]).map(normalizeBackendBatch);
    },
    enabled,
  });
}

export function useBuyerBatchDetailQuery(id?: string, enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.batchDetail(id || ""),
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<Record<string, unknown>>>(
        `/api/v1/buyer/batches/${encodeURIComponent(id || "")}`
      );
      const raw = (res?.data || res) as Record<string, unknown>;
      return normalizeBackendBatch(raw);
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useBuyerOrdersQuery(
  params?: { page?: number; limit?: number; status?: string },
  enabled = true
) {
  return useQuery({
    queryKey: buyerQueryKeys.orders(params),
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params?.page) search.set("page", String(params.page));
      if (params?.limit) search.set("limit", String(params.limit));
      if (params?.status) search.set("status", params.status);
      const qs = search.toString();
      const res = await apiFetch<unknown>(`/api/v1/buyer/orders${qs ? `?${qs}` : ""}`);
      return extractList<Record<string, unknown>>(res, ["orders"]).map(normalizeBackendOrder);
    },
    enabled,
  });
}

export function useBuyerOrderDetailQuery(id?: string) {
  return useQuery({
    queryKey: buyerQueryKeys.orderDetail(id || ""),
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<Record<string, unknown>>>(
        `/api/v1/buyer/orders/${encodeURIComponent(id || "")}`
      );
      const raw = (res?.data || res) as Record<string, unknown>;
      return normalizeBackendOrder(raw);
    },
    enabled: Boolean(id),
  });
}

export function useCreateBuyerOrderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { batch_id: string; item_qty: number }) => {
      return apiFetch<StandardApiResponse>("/api/v1/buyer/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["buyer", "orders"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "invoices"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "batches"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "tracking"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "notifications"] });
    },
  });
}

// ============================================================================
// 4. BUYER INVOICES & PAYMENTS (/api/v1/buyer/invoices)
// ============================================================================

export function normalizeBackendInvoiceToBill(raw: Record<string, unknown>): Bill {
  const batchObj = (raw.batch as Record<string, unknown>) || {};
  const countryCode = String(
    raw.countryCode || raw.country_code || batchObj.countryCode || batchObj.country_code || "KR"
  );
  const meta = getCountryMeta(countryCode);
  const batchNumber = batchObj.batchNumber ?? batchObj.batch_number;
  const batchCode = String(
    batchObj.code ||
      (batchNumber ? `${meta.code}-${String(batchNumber).padStart(3, "0")}` : "BATCH")
  );

  const available = raw.available !== false;
  const priceStatus =
    String(raw.price_status || (available ? "AVAILABLE" : "PENDING")).toUpperCase() === "PENDING"
      ? "PENDING"
      : "AVAILABLE";

  const rawTotalAmount = Number(raw.total_amount ?? raw.totalAmount ?? 0);
  const rawPenaltyAmount = Number(raw.penalty_amount ?? raw.penaltyAmount ?? 0);
  const rawAmountDue = Number(raw.amount_due ?? rawTotalAmount + rawPenaltyAmount);
  const rawTotalPaid = Number(raw.total_paid ?? 0);
  const rawRemainingAmount = Number(
    raw.remaining_amount ?? Math.max(rawAmountDue - rawTotalPaid, 0)
  );
  const penaltyWaived = Boolean(raw.penalty_waived);
  const rawStatus = String(raw.invoice_status || raw.status || "UNPAID").toUpperCase();

  const itemDetail = Array.isArray(raw.item_detail)
    ? (raw.item_detail as Array<{
        item_name?: string;
        qty?: number;
        harga_per_buyer?: number;
      }>)
    : [];

  const summary = String(
    batchObj.title ||
      (itemDetail.length > 0
        ? itemDetail.map((i) => `${i.item_name || "Item"} (${i.qty || 1}x)`).join(", ")
        : `Tagihan Batch ${batchCode}`)
  );

  const breakdown: BillBreakdownRow[] =
    itemDetail.length > 0
      ? itemDetail.map((it) => ({
          label: `${it.item_name || "Item"} (${it.qty || 1} pcs)`,
          value: formatRupiah(Number(it.harga_per_buyer || 0) * Number(it.qty || 1)),
        }))
      : [{ label: "Batch", value: summary }];

  if (rawPenaltyAmount > 0) {
    breakdown.push({ label: "Denda keterlambatan", value: formatRupiah(rawPenaltyAmount) });
  } else if (penaltyWaived) {
    breakdown.push({ label: "Denda keterlambatan", value: "Dibebaskan Admin" });
  }
  if (rawTotalPaid > 0) {
    breakdown.push({ label: "Sudah dibayar (Disetujui)", value: formatRupiah(rawTotalPaid) });
    breakdown.push({ label: "Sisa tagihan", value: formatRupiah(rawRemainingAmount) });
  }

  return {
    id: String(raw.id || `INV-${batchCode}`),
    type: "Batch Payment",
    batchId: String(raw.batch_id || batchObj.id || ""),
    batch: batchCode,
    country: meta.country,
    flag: meta.flag,
    summary,
    available,
    priceStatus,
    rawTotalAmount,
    rawPenaltyAmount,
    rawAmountDue,
    rawTotalPaid,
    rawRemainingAmount,
    penaltyWaived,
    total: available ? formatRupiah(rawAmountDue) : "Harga belum tersedia",
    amountDue: formatRupiah(rawAmountDue),
    totalPaid: formatRupiah(rawTotalPaid),
    remainingAmount: formatRupiah(rawRemainingAmount),
    penaltyAmount: formatRupiah(rawPenaltyAmount),
    due: formatDateShort(String(raw.deadline_payment || raw.deadlinePayment || "")),
    status: mapInvoicePaymentStatus(rawStatus, available),
    rawStatus,
    latestPaymentStatus: raw.latest_payment_status
      ? (String(raw.latest_payment_status).toUpperCase() as VerificationStatusType)
      : null,
    rejectReason: raw.reject_reason ? String(raw.reject_reason) : null,
    breakdown,
  };
}

export function useBuyerInvoicesQuery(
  params?: { page?: number; limit?: number; status?: string; batch_id?: string },
  enabled = true
) {
  return useQuery({
    queryKey: buyerQueryKeys.invoices(params),
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params?.page) search.set("page", String(params.page));
      if (params?.limit) search.set("limit", String(params.limit));
      if (params?.status) search.set("status", params.status);
      if (params?.batch_id) search.set("batch_id", params.batch_id);
      const qs = search.toString();
      const res = await apiFetch<unknown>(`/api/v1/buyer/invoices${qs ? `?${qs}` : ""}`);
      return extractList<Record<string, unknown>>(res, ["invoices"]).map(
        normalizeBackendInvoiceToBill
      );
    },
    enabled,
  });
}

export interface NormalizedPaymentAttempt {
  id: string;
  amountNumber: number;
  amount: string;
  method: string;
  date: string;
  status: "Approved" | "Rejected" | "Pending Verification";
  rawStatus: VerificationStatusType;
  rejectReason: string;
  proofUrl: string;
}

export function normalizePaymentAttempt(
  raw: Record<string, unknown>,
  idx: number
): NormalizedPaymentAttempt {
  const s = String(
    raw.verificationStatus || raw.taxVerificationStatus || raw.status || "PENDING"
  ).toUpperCase() as VerificationStatusType;
  const amountNumber = Number(raw.amount || 0);
  return {
    id: String(raw.id || `attempt-${idx}`),
    amountNumber,
    amount: formatRupiah(amountNumber),
    method: String(raw.paymentMethod || raw.payment_method || "BCA"),
    date: formatDateTimeWib(
      String(raw.paymentDate || raw.payment_date || raw.createdAt || raw.created_at || "")
    ),
    status:
      s === "APPROVED"
        ? "Approved"
        : s === "REJECTED"
          ? "Rejected"
          : "Pending Verification",
    rawStatus: s,
    rejectReason: String(raw.rejectReason || raw.reject_reason || ""),
    proofUrl: String(raw.paymentProofUrl || raw.taxPaymentProofUrl || ""),
  };
}

export function useBuyerInvoiceDetailQuery(id?: string, enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.invoiceDetail(id || ""),
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<Record<string, unknown>>>(
        `/api/v1/buyer/invoices/${encodeURIComponent(id || "")}`
      );
      const raw = (res?.data || res) as Record<string, unknown>;
      const bill = normalizeBackendInvoiceToBill({ ...raw, id: raw.id || id });
      const payments = Array.isArray(raw.payments)
        ? (raw.payments as Record<string, unknown>[]).map(normalizePaymentAttempt)
        : [];
      return {
        bill,
        payments,
        unavailableMessage: raw.available === false ? String(raw.message || "") : null,
      };
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useBuyerInvoicePaymentsQuery(invoiceId?: string, enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.invoicePayments(invoiceId || ""),
    queryFn: async () => {
      const res = await apiFetch<unknown>(
        `/api/v1/buyer/invoices/${encodeURIComponent(invoiceId || "")}/payments`
      );
      return extractList<Record<string, unknown>>(res, ["payments"]).map(normalizePaymentAttempt);
    },
    enabled: Boolean(invoiceId) && enabled,
  });
}

export function useUploadInvoicePaymentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      invoiceId: string;
      proof: File;
      amount: number;
      payment_method: PaymentMethodType;
      payment_date?: string;
    }) => {
      const formData = new FormData();
      formData.append("proof", payload.proof);
      formData.append("amount", String(Math.round(payload.amount)));
      formData.append("payment_method", payload.payment_method);
      const wibIso = wibDateStringToIso(payload.payment_date || getTodayWibDateString());
      formData.append("payment_date", wibIso);

      return apiFetch<StandardApiResponse>(
        `/api/v1/buyer/invoices/${encodeURIComponent(payload.invoiceId)}/payments`,
        {
          method: "POST",
          body: formData,
        }
      );
    },
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["buyer", "invoices"] });
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.invoiceDetail(vars.invoiceId) });
      void queryClient.invalidateQueries({
        queryKey: buyerQueryKeys.invoicePayments(vars.invoiceId),
      });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "orders"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "history"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "notifications"] });
    },
  });
}

// ============================================================================
// 5. BUYER TAXES (/api/v1/buyer/taxes)
// ============================================================================

export interface NormalizedTaxBreakdown {
  batchId: string;
  batchCode: string;
  countryCode: string;
  itemDesc: string;
  qty: number;
  category: string;
  rateTax: number;
  subtotalTax: number;
}

export interface NormalizedTax {
  id: string;
  batch: string;
  country: string;
  flag: string;
  releaseName: string;
  releasePeriod: string;
  totalPc: number;
  rawTotalTax: number;
  rawPenaltyAmount: number;
  rawAmountDue: number;
  rawTotalPaid: number;
  rawRemainingAmount: number;
  tax: string;
  nonPc: string;
  penalty: string;
  total: string;
  totalPaid: string;
  remainingAmount: string;
  due: string;
  rawStatus: string;
  status: PaymentStatus;
  latestPaymentStatus: VerificationStatusType | null;
  rejectReason: string | null;
  showCheckoutReminder: boolean;
  maxCheckoutDate: string;
  breakdownList: NormalizedTaxBreakdown[];
  payments: NormalizedPaymentAttempt[];
}

export function normalizeBackendTax(raw: Record<string, unknown>): NormalizedTax {
  const breakdownArr = Array.isArray(raw.breakdown_detail)
    ? (raw.breakdown_detail as Record<string, unknown>[])
    : [];

  const breakdownList: NormalizedTaxBreakdown[] = breakdownArr.map((row) => {
    const cCode = String(row.country || "KR").toUpperCase();
    const bNum = row.batch_number !== undefined ? Number(row.batch_number) : 0;
    const bCode = bNum > 0 ? `${cCode}-${String(bNum).padStart(3, "0")}` : String(row.batch_id || "BATCH");
    return {
      batchId: String(row.batch_id || ""),
      batchCode: bCode,
      countryCode: cCode,
      itemDesc: String(row.item_desc || "Item"),
      qty: Number(row.qty || 1),
      category: String(row.category || "PC"),
      rateTax: Number(row.rate_tax || 0),
      subtotalTax: Number(row.subtotal_tax || 0),
    };
  });

  const firstCountry = breakdownList[0]?.countryCode || "KR";
  const meta = getCountryMeta(firstCountry);
  const uniqueBatches = Array.from(new Set(breakdownList.map((b) => b.batchCode).filter(Boolean)));
  const batchLabel =
    uniqueBatches.length > 0
      ? uniqueBatches.join(", ")
      : String(raw.release_name || "Tax Periodik");

  const pcRows = breakdownList.filter((b) => b.category.toUpperCase() === "PC");
  const nonPcRows = breakdownList.filter((b) => b.category.toUpperCase() !== "PC");
  const totalPc = pcRows.reduce((sum, r) => sum + r.qty, 0);
  const pcTaxSum = pcRows.reduce((sum, r) => sum + r.subtotalTax, 0);
  const nonPcTaxSum = nonPcRows.reduce((sum, r) => sum + r.subtotalTax, 0);

  const rawTotalTax = Number(raw.tax_invoice_total ?? 0);
  const rawPenaltyAmount = Number(raw.penalty_amount ?? 0);
  const rawAmountDue = Number(raw.amount_due ?? rawTotalTax + rawPenaltyAmount);
  const rawTotalPaid = Number(raw.total_paid ?? 0);
  const rawRemainingAmount = Number(
    raw.remaining_amount ?? Math.max(rawAmountDue - rawTotalPaid, 0)
  );
  const rawStatus = String(raw.status || "RELEASED").toUpperCase();
  const latestPaymentStatus = raw.latest_payment_status
    ? (String(raw.latest_payment_status).toUpperCase() as VerificationStatusType)
    : null;

  const effectivePaymentStatus: PaymentStatus =
    rawStatus === "PAID"
      ? "Paid"
      : latestPaymentStatus === "PENDING"
        ? "Pending Verification"
        : rawStatus === "OVERDUE"
          ? "Overdue"
          : "Unpaid";

  const payments = Array.isArray(raw.payments)
    ? (raw.payments as Record<string, unknown>[]).map(normalizePaymentAttempt)
    : [];

  return {
    id: String(raw.id || ""),
    batch: batchLabel,
    country: meta.country,
    flag: meta.flag,
    releaseName: String(raw.release_name || "Tagihan Tax"),
    releasePeriod: String(raw.release_period || "-"),
    totalPc,
    rawTotalTax,
    rawPenaltyAmount,
    rawAmountDue,
    rawTotalPaid,
    rawRemainingAmount,
    tax: formatRupiah(breakdownList.length > 0 ? pcTaxSum : rawTotalTax),
    nonPc: formatRupiah(nonPcTaxSum),
    penalty: formatRupiah(rawPenaltyAmount),
    total: formatRupiah(rawAmountDue),
    totalPaid: formatRupiah(rawTotalPaid),
    remainingAmount: formatRupiah(rawRemainingAmount),
    due: formatDateShort(String(raw.deadline_payment || "")),
    rawStatus,
    status: effectivePaymentStatus,
    latestPaymentStatus,
    rejectReason: raw.reject_reason ? String(raw.reject_reason) : null,
    showCheckoutReminder: Boolean(raw.show_checkout_reminder),
    maxCheckoutDate: formatDateShort(String(raw.max_checkout_date || "")),
    breakdownList,
    payments,
  };
}

export function useBuyerTaxesQuery(
  params?: { page?: number; limit?: number; status?: string },
  enabled = true
) {
  return useQuery({
    queryKey: buyerQueryKeys.taxes(params),
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params?.page) search.set("page", String(params.page));
      if (params?.limit) search.set("limit", String(params.limit));
      if (params?.status) search.set("status", params.status);
      const qs = search.toString();
      const res = await apiFetch<unknown>(`/api/v1/buyer/taxes${qs ? `?${qs}` : ""}`);
      return extractList<Record<string, unknown>>(res, ["taxes"]).map(normalizeBackendTax);
    },
    enabled,
  });
}

export function useBuyerTaxDetailQuery(id?: string, enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.taxDetail(id || ""),
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<Record<string, unknown>>>(
        `/api/v1/buyer/taxes/${encodeURIComponent(id || "")}`
      );
      return normalizeBackendTax((res?.data || res) as Record<string, unknown>);
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useBuyerTaxPaymentsQuery(taxId?: string, enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.taxPayments(taxId || ""),
    queryFn: async () => {
      const res = await apiFetch<unknown>(
        `/api/v1/buyer/taxes/${encodeURIComponent(taxId || "")}/payments`
      );
      return extractList<Record<string, unknown>>(res, ["payments"]).map(normalizePaymentAttempt);
    },
    enabled: Boolean(taxId) && enabled,
  });
}

export function useUploadTaxPaymentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      taxId: string;
      proof: File;
      amount: number;
      payment_method: PaymentMethodType;
      payment_date?: string;
    }) => {
      const formData = new FormData();
      formData.append("proof", payload.proof);
      formData.append("amount", String(Math.round(payload.amount)));
      formData.append("payment_method", payload.payment_method);
      const wibIso = wibDateStringToIso(payload.payment_date || getTodayWibDateString());
      formData.append("payment_date", wibIso);

      return apiFetch<StandardApiResponse>(
        `/api/v1/buyer/taxes/${encodeURIComponent(payload.taxId)}/payments`,
        {
          method: "POST",
          body: formData,
        }
      );
    },
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["buyer", "taxes"] });
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.taxDetail(vars.taxId) });
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.taxPayments(vars.taxId) });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "invoices"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "history"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "notifications"] });
    },
  });
}

// ============================================================================
// 6. BUYER TRACKING & HISTORY (/api/v1/buyer/tracking & /api/v1/buyer/history)
// ============================================================================

export function useBuyerTrackingQuery(
  params?: { page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: buyerQueryKeys.tracking(params),
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params?.page) search.set("page", String(params.page));
      if (params?.limit) search.set("limit", String(params.limit));
      const qs = search.toString();
      const res = await apiFetch<unknown>(`/api/v1/buyer/tracking${qs ? `?${qs}` : ""}`);
      return extractList<Record<string, unknown>>(res, ["trackings", "tracking"]).map(
        normalizeBackendOrder
      );
    },
    enabled,
  });
}

export interface NormalizedBatchHistoryItem {
  id: string;
  batchId: string;
  batch: string;
  country: string;
  flag: string;
  title: string;
  date: string;
  total: string;
  invoiceStatus: string;
  batchStatus: string;
  invoiceCode: string;
}

export function normalizeBackendBatchHistory(
  raw: Record<string, unknown>
): NormalizedBatchHistoryItem {
  const batchObj = (raw.batch as Record<string, unknown>) || {};
  const countryCode = String(batchObj.countryCode || "KR");
  const meta = getCountryMeta(countryCode);
  const batchNumber = batchObj.batchNumber ?? 0;
  const batchCode = batchNumber
    ? `${meta.code}-${String(batchNumber).padStart(3, "0")}`
    : String(raw.batch_id || "BATCH");
  const id = String(raw.id || batchCode);

  return {
    id,
    batchId: String(raw.batch_id || batchObj.id || ""),
    batch: batchCode,
    country: meta.country,
    flag: meta.flag,
    title: String(batchObj.title || `Batch ${batchCode}`),
    date: formatDateShort(String(batchObj.batchDate || raw.created_at || "")),
    total: formatRupiah(Number(raw.total_amount ?? 0)),
    invoiceStatus: String(raw.invoice_status || "PAID"),
    batchStatus: String(batchObj.status || "OPEN"),
    invoiceCode: `INV-${id.slice(-6).toUpperCase()}`,
  };
}

export function useBuyerHistoryBatchesQuery(
  params?: { page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: buyerQueryKeys.historyBatches(params),
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params?.page) search.set("page", String(params.page));
      if (params?.limit) search.set("limit", String(params.limit));
      const qs = search.toString();
      const res = await apiFetch<unknown>(`/api/v1/buyer/history/batches${qs ? `?${qs}` : ""}`);
      return extractList<Record<string, unknown>>(res, ["batches"]).map(
        normalizeBackendBatchHistory
      );
    },
    enabled,
  });
}

export interface NormalizedPaymentHistoryItem {
  id: string;
  invoiceId: string;
  date: string;
  type: "Batch Payment" | "Tax Payment";
  batch: string;
  amount: string;
  method: string;
  status: "Approved" | "Rejected" | "Pending Verification";
  notes: string | null;
}

export function normalizeBackendPaymentHistory(
  raw: Record<string, unknown>,
  idx: number
): NormalizedPaymentHistoryItem {
  const invoiceObj = (raw.invoice as Record<string, unknown>) || {};
  const batchObj = (invoiceObj.batch as Record<string, unknown>) || {};
  const countryCode = String(batchObj.countryCode || raw.country_code || "KR");
  const meta = getCountryMeta(countryCode);
  const batchNumber = batchObj.batchNumber;
  const batchCode = batchNumber
    ? `${meta.code}-${String(batchNumber).padStart(3, "0")}`
    : `PAY-${idx + 1}`;
  const rawStatus = String(
    raw.verification_status || raw.verificationStatus || "APPROVED"
  ).toUpperCase();

  return {
    id: String(raw.id || `pay-${idx}`),
    invoiceId: String(raw.invoice_id || raw.invoiceId || ""),
    date: formatDateShort(
      String(raw.verified_at || raw.payment_date || raw.created_at || "")
    ),
    type: "Batch Payment",
    batch: batchCode,
    amount: formatRupiah(Number(raw.amount || 0)),
    method: String(raw.payment_method || raw.paymentMethod || "BCA"),
    status:
      rawStatus === "APPROVED"
        ? "Approved"
        : rawStatus === "REJECTED"
          ? "Rejected"
          : "Pending Verification",
    notes: raw.notes ? String(raw.notes) : null,
  };
}

export function useBuyerHistoryPaymentsQuery(
  params?: { page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: buyerQueryKeys.historyPayments(params),
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params?.page) search.set("page", String(params.page));
      if (params?.limit) search.set("limit", String(params.limit));
      const qs = search.toString();
      const res = await apiFetch<unknown>(`/api/v1/buyer/history/payments${qs ? `?${qs}` : ""}`);
      return extractList<Record<string, unknown>>(res, ["payments"]).map(
        normalizeBackendPaymentHistory
      );
    },
    enabled,
  });
}

// ============================================================================
// 7. BUYER NOTIFICATIONS & PUBLIC CONTENT (/api/v1/buyer/notifications & /api/v1/content)
// ============================================================================

export interface NormalizedNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  type: string;
  referenceId: string | null;
  triggeredByEvent: string;
  unread: boolean;
}

export function useBuyerNotificationsQuery(
  params?: { page?: number; limit?: number; is_read?: string },
  enabled = true
) {
  return useQuery({
    queryKey: buyerQueryKeys.notifications(params),
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params?.page) search.set("page", String(params.page));
      if (params?.limit) search.set("limit", String(params.limit));
      if (params?.is_read) search.set("is_read", params.is_read);
      const qs = search.toString();
      const res = await apiFetch<unknown>(`/api/v1/buyer/notifications${qs ? `?${qs}` : ""}`);
      return extractList<Record<string, unknown>>(res, ["notifications"]).map(
        (n, idx): NormalizedNotification => ({
          id: String(n.id || `notif-${idx}`),
          title: String(n.title || "Update Pesanan"),
          detail: String(n.body || n.message || ""),
          time: formatDateTimeWib(String(n.created_at || n.createdAt || "")),
          type: String(n.type || "INVOICE_NEW").toUpperCase(),
          referenceId: n.reference_id ? String(n.reference_id) : null,
          triggeredByEvent: String(n.triggered_by_event || ""),
          unread: !(n.is_read ?? n.isRead ?? false),
        })
      );
    },
    enabled,
    refetchInterval: 60_000,
  });
}

export function useUnreadNotificationsCountQuery(enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.unreadCount,
    queryFn: async () => {
      const res = await apiFetch<
        StandardApiResponse<{ unread_count?: number; unreadCount?: number; count?: number }>
      >("/api/v1/buyer/notifications/unread-count");
      return res?.data?.unread_count ?? res?.data?.unreadCount ?? res?.data?.count ?? 0;
    },
    enabled,
    refetchInterval: 60_000,
  });
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (notificationId: string) => {
      return apiFetch<StandardApiResponse>(
        `/api/v1/buyer/notifications/${encodeURIComponent(notificationId)}/read`,
        {
          method: "PATCH",
        }
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["buyer", "notifications"] });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      return apiFetch<StandardApiResponse>("/api/v1/buyer/notifications/read-all", {
        method: "PATCH",
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["buyer", "notifications"] });
    },
  });
}

export function useFaqQuery() {
  return useQuery({
    queryKey: buyerQueryKeys.faq,
    queryFn: async () => {
      const res = await apiFetch<unknown>("/api/v1/content/faq");
      const list = extractList<{
        question?: string;
        answer?: string;
      }>(res, ["faqs", "faq"]);
      return list.map(
        (item) => [String(item.question || ""), String(item.answer || "")] as [string, string]
      );
    },
    staleTime: 1000 * 60 * 10,
  });
}

export interface CsContactData {
  csContact?: string;
  whatsapp?: string;
  email?: string;
  url?: string;
  phone?: string;
}

export function useCsContactQuery() {
  return useQuery({
    queryKey: buyerQueryKeys.csContact,
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<CsContactData> | CsContactData>(
        "/api/v1/content/cs-contact"
      );
      if (res && typeof res === "object" && "data" in res && res.data) {
        return res.data;
      }
      return (res as CsContactData) || null;
    },
    staleTime: 1000 * 60 * 10,
  });
}

export function mergeOrderWithTracking(
  order: NormalizedOrder,
  trackingByBatch: Map<string, NormalizedOrder>
): NormalizedOrder {
  const tr = trackingByBatch.get(order.batchId);
  if (!tr) return order;
  return {
    ...order,
    status: order.orderStatus === "CANCELLED" ? "Cancelled" : tr.status,
    rawTrackingStatus: tr.rawTrackingStatus,
    stageIndex: tr.stageIndex,
    resi: tr.resi.length > 0 ? tr.resi : order.resi,
    whName: tr.whName !== "-" ? tr.whName : order.whName,
    boxNo: tr.boxNo !== "-" ? tr.boxNo : order.boxNo,
    notes: tr.notes || order.notes,
    checkoutLinks: tr.checkoutLinks ?? order.checkoutLinks,
    updatedAt: tr.updatedAt !== "-" ? tr.updatedAt : order.updatedAt,
  };
}

export function taxToBill(t: NormalizedTax): Bill {
  return {
    id: t.id,
    type: "Tax Payment",
    batchId: t.breakdownList[0]?.batchId || "",
    batch: t.batch,
    country: t.country,
    flag: t.flag || "📦",
    summary: `Tax · ${t.releaseName}`,
    available: true,
    rawTotalAmount: t.rawTotalTax,
    rawPenaltyAmount: t.rawPenaltyAmount,
    rawAmountDue: t.rawAmountDue,
    rawTotalPaid: t.rawTotalPaid,
    rawRemainingAmount: t.rawRemainingAmount,
    penaltyWaived: false,
    total: t.total,
    amountDue: t.total,
    totalPaid: t.totalPaid,
    remainingAmount: t.remainingAmount,
    penaltyAmount: t.penalty,
    due: t.due,
    status: t.status,
    rawStatus: t.rawStatus,
    latestPaymentStatus: t.latestPaymentStatus,
    rejectReason: t.rejectReason,
    breakdown: [
      { label: "Photocard quantity", value: `${t.totalPc} PC` },
      { label: "Tax amount", value: t.tax },
      { label: "Non-PC amount", value: t.nonPc },
      ...(t.rawPenaltyAmount > 0 ? [{ label: "Denda", value: t.penalty }] : []),
      ...(t.rawTotalPaid > 0
        ? [
            { label: "Sudah dibayar", value: t.totalPaid },
            { label: "Sisa tagihan", value: t.remainingAmount },
          ]
        : []),
    ],
  };
}
