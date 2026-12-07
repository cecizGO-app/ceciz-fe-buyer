import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiFetch,
  formatDateShort,
  formatDateTimeWib,
  formatRupiah,
  getCountryMeta,
  type StandardApiResponse,
} from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import type { OrderStatus, PaymentStatus, Bill } from "@/lib/mock-data";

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

/**
 * Helper untuk mengekstrak array dari berbagai bentuk response standar ceciz-backend
 */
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
    const allKeys = [
      ...candidateKeys,
      "items",
      "rows",
      "results",
      "list",
      "data",
    ];
    for (const key of allKeys) {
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
    role?: string;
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

export function useSignInEmailMutation() {
  const queryClient = useQueryClient();
  return useMutation<{ ok: boolean }, Error, { email: string; password: string }>({
    mutationFn: async (payload: { email: string; password: string }) => {
      const result = await authClient.signIn.email({
        email: payload.email,
        password: payload.password,
      });
      if (result.error) {
        throw new Error(result.error.message || "Email atau password salah.");
      }
      return { ok: true };
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.session });
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.profile });
    },
  });
}

export function useSignInGoogleMutation() {
  return useMutation<{ ok: boolean }, Error, string | undefined>({
    mutationFn: async (callbackPath?: string) => {
      sessionStorage.removeItem("ceciz_signed_out");
      localStorage.setItem("ceciz_oauth_pending", "true");

      const isLocalhost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname === "[::1]";

      if (isLocalhost) {
        window.location.assign("/ceciz-go-login");
        return { ok: true };
      }

      const targetPath = callbackPath || "/?auth_callback=google";
      const callbackURL = `${window.location.origin}${targetPath.startsWith("/") ? targetPath : `/${targetPath}`}`;

      const res = await fetch("/ceciz-go-post", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          provider: "google",
          callbackURL,
          disableRedirect: true,
        }),
      });

      if (!res.ok) {
        throw new Error(`Gagal memulai login Google (${res.status}).`);
      }

      const data = (await res.json()) as { url?: string; data?: { url?: string } };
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
    onSuccess: () => {
      queryClient.clear();
    },
  });
}

// ============================================================================
// 2. BUYER PROFILE, ONBOARDING & R2 UPLOAD (/api/v1/buyer/me & /api/v1/upload)
// ============================================================================

export interface BackendBuyerProfile {
  id?: string;
  name?: string;
  email?: string;
  contact?: string;
  phone?: string;
  idLine?: string;
  id_line?: string;
  lineId?: string;
  lineDn?: string;
  address?: string;
  selectedGo?: "GO 1" | "GO 2";
  isOnboarded?: boolean;
  is_onboarded?: boolean;
  hasOnboarded?: boolean;
  has_onboarded?: boolean;
  hasCompletedOnboarding?: boolean;
  has_completed_onboarding?: boolean;
  onboarded?: boolean;
  onboardingCompleted?: boolean;
  onboarding_completed?: boolean;
  onboardedAt?: string | null;
  onboarded_at?: string | null;
  onboardingCompletedAt?: string | null;
  onboarding_completed_at?: string | null;
  onboardingStatus?: string;
  onboarding_status?: string;
  image?: string;
}

export function useBuyerProfileQuery(enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.profile,
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<BackendBuyerProfile> | BackendBuyerProfile>(
        "/api/v1/buyer/me"
      );
      if (res && typeof res === "object" && "data" in res && res.data) {
        const d = res.data as Record<string, unknown>;
        return {
          ...(d.user && typeof d.user === "object" ? (d.user as Record<string, unknown>) : {}),
          ...(d.buyer && typeof d.buyer === "object" ? (d.buyer as Record<string, unknown>) : {}),
          ...(d.profile && typeof d.profile === "object"
            ? (d.profile as Record<string, unknown>)
            : {}),
          ...d,
        } as BackendBuyerProfile;
      }
      return res as BackendBuyerProfile;
    },
    enabled,
    retry: false,
    staleTime: 1000 * 30,
  });
}

export function useUpdateBuyerProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name?: string;
      contact?: string;
      idLine?: string;
      address?: string;
    }) => {
      const cleanPayload = Object.fromEntries(
        Object.entries(payload).filter(([, v]) => v !== undefined && v !== "")
      );
      return apiFetch<StandardApiResponse<BackendBuyerProfile>>("/api/v1/buyer/me", {
        method: "PATCH",
        body: JSON.stringify(cleanPayload),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.profile });
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.session });
    },
  });
}

export function useCompleteOnboardingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      return apiFetch<StandardApiResponse>("/api/v1/buyer/me/onboarding", {
        method: "PATCH",
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: buyerQueryKeys.profile });
    },
  });
}

export function useUploadImageMutation() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiFetch<StandardApiResponse<{ url?: string; fileUrl?: string }>>(
        "/api/v1/upload",
        {
          method: "POST",
          body: formData,
        }
      );
      return res?.data?.url || res?.data?.fileUrl || "";
    },
  });
}

// ============================================================================
// 3. BUYER BATCHES & ORDERS (/api/v1/buyer/batches & /api/v1/buyer/orders)
// ============================================================================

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
  shippingFee: string;
  feeGo: string;
  feeRekap: string;
  rateHarian: number | null;
}

export function normalizeBackendBatch(raw: Record<string, unknown>): NormalizedBatch {
  const countryCode = String(raw.countryCode || raw.country_code || "KR");
  const meta = getCountryMeta(countryCode);
  const batchNumber = raw.batchNumber ?? raw.batch_number;
  const code = String(
    raw.batchCode ||
    raw.batch_code ||
    raw.code ||
    (batchNumber ? `${meta.code}-${String(batchNumber).padStart(3, "0")}` : raw.id || "BATCH")
  );

  return {
    id: String(raw.id || code),
    code,
    countryCode: meta.code,
    country: meta.country,
    flag: meta.flag,
    title: String(raw.title || `Group Order ${code}`),
    description: String(raw.description || `Batch pre-order ${meta.country}`),
    batchDate: formatDateShort(
      String(raw.batchDate || raw.batch_date || raw.createdAt || raw.created_at || "")
    ),
    status: String(raw.status || "OPEN").toUpperCase(),
    shippingFee: formatRupiah(Number(raw.shippingFee ?? raw.shipping_fee ?? 0)),
    feeGo: formatRupiah(Number(raw.feeGo ?? raw.fee_go ?? 0)),
    feeRekap: formatRupiah(Number(raw.feeRekap ?? raw.fee_rekap ?? 0)),
    rateHarian:
      raw.rateHarian !== undefined || raw.rate_harian !== undefined
        ? Number(raw.rateHarian ?? raw.rate_harian)
        : null,
  };
}

export function mapTrackingOrOrderStatus(rawStatus?: string): OrderStatus {
  const s = (rawStatus || "").toUpperCase();
  if (s === "COMPLETED" || s === "DISTRIBUTED" || s === "DONE" || s === "DELIVERED") {
    return "Completed";
  }
  if (s === "ARRIVED" || s === "ARRIVED_INA" || s === "ARRIVED_INDONESIA" || s === "INA_WAREHOUSE") {
    return "Arrived Indonesia";
  }
  if (s === "OTW_INA" || s === "OTW_INDONESIA" || s === "SHIPPING" || s === "IN_TRANSIT") {
    return "OTW Indonesia";
  }
  if (
    s === "AT_WH" ||
    s === "ARRIVED_WH" ||
    s === "ARRIVED_WAREHOUSE" ||
    s === "WAREHOUSE" ||
    s === "AT_WAREHOUSE"
  ) {
    return "Arrived Warehouse";
  }
  if (s === "OPEN") return "Open";
  return "Ordered";
}

export function mapTrackingStageIndex(rawStatus?: string): number {
  const s = (rawStatus || "").toUpperCase();
  if (s === "DISTRIBUTED" || s === "COMPLETED") return 5;
  if (s === "ARRIVED" || s === "ARRIVED_INA" || s === "ARRIVED_INDONESIA") return 4;
  if (s === "OTW_INA" || s === "OTW_INDONESIA") return 3;
  if (s === "AT_WH" || s === "ARRIVED_WH" || s === "ARRIVED_WAREHOUSE") return 2;
  if (s === "OTW_WH" || s === "PROCESSING" || s === "CONFIRMED") return 1;
  return 0; // PO / PENDING / ORDERED
}

export function mapInvoicePaymentStatus(rawStatus?: string): PaymentStatus {
  const s = (rawStatus || "").toUpperCase();
  if (s === "PAID" || s === "APPROVED") return "Paid";
  if (s === "AWAITING_VERIFICATION" || s === "PENDING" || s === "PENDING_VERIFICATION") {
    return "Pending Verification";
  }
  if (s === "OVERDUE") return "Overdue";
  return "Unpaid";
}

export interface NormalizedOrder {
  id: string;
  batchId: string;
  batch: string;
  country: string;
  flag: string;
  item: string;
  date: string;
  updatedAt: string;
  quantity: number;
  status: OrderStatus;
  rawTrackingStatus: string;
  stageIndex: number;
  payment: PaymentStatus;
  total: string;
  invoice: string;
  invoiceId: string;
  whName: string;
  resi: string[];
}

export function normalizeBackendOrder(raw: Record<string, unknown>): NormalizedOrder {
  const batchObj = (raw.batch as Record<string, unknown>) || {};
  const trackingObj =
    (raw.tracking as Record<string, unknown>) ||
    (batchObj.tracking as Record<string, unknown>) ||
    {};
  const invoiceObj = (raw.invoice as Record<string, unknown>) || {};
  const itemsArr = Array.isArray(raw.items)
    ? (raw.items as Record<string, unknown>[])
    : Array.isArray(batchObj.items)
      ? (batchObj.items as Record<string, unknown>[])
      : [];

  const countryCode = String(
    raw.countryCode || raw.country_code || batchObj.countryCode || batchObj.country_code || "KR"
  );
  const meta = getCountryMeta(countryCode);
  const batchNumber = batchObj.batchNumber ?? batchObj.batch_number ?? raw.batchNumber ?? raw.batch_number;
  const batchCode = String(
    raw.batchCode ||
    raw.batch_code ||
    batchObj.batchCode ||
    batchObj.batch_code ||
    batchObj.code ||
    (batchNumber ? `${meta.code}-${String(batchNumber).padStart(3, "0")}` : raw.id || "BATCH")
  );

  const rawTrackingStatus = String(
    trackingObj.trackingStatus ||
    trackingObj.tracking_status ||
    trackingObj.status ||
    batchObj.trackingStatus ||
    batchObj.tracking_status ||
    raw.trackingStatus ||
    raw.tracking_status ||
    raw.status ||
    "PO"
  );

  const rawPaymentStatus = String(
    invoiceObj.status || raw.paymentStatus || raw.payment_status || raw.invoiceStatus || raw.invoice_status || "UNPAID"
  );

  const totalAmount =
    Number(
      invoiceObj.totalAmount ??
      invoiceObj.total_amount ??
      invoiceObj.amount ??
      raw.totalPrice ??
      raw.total_price ??
      raw.totalAmount ??
      raw.total_amount ??
      raw.hargaJualPerBuyer ??
      raw.amount ??
      0
    ) || 0;

  const itemDescriptions = itemsArr
    .map((it) => String(it.description || it.title || it.name || ""))
    .filter(Boolean)
    .join(", ");

  const rawResi =
    trackingObj.resiNumber ??
    trackingObj.resi_number ??
    trackingObj.trackingNumber ??
    trackingObj.tracking_number ??
    raw.resiNumber ??
    raw.resi_number ??
    raw.resi;

  const resiList = Array.isArray(rawResi)
    ? rawResi.map(String)
    : rawResi
      ? [String(rawResi)]
      : [];

  const updatedRaw = String(
    trackingObj.updatedAt ||
    trackingObj.updated_at ||
    raw.updatedAt ||
    raw.updated_at ||
    raw.createdAt ||
    raw.created_at ||
    ""
  );

  return {
    id: String(raw.id || batchCode),
    batchId: String(raw.batchId || raw.batch_id || batchObj.id || ""),
    batch: batchCode,
    country: meta.country,
    flag: meta.flag,
    item: String(
      itemDescriptions ||
      raw.title ||
      raw.description ||
      batchObj.title ||
      batchObj.description ||
      `Pesanan Batch ${batchCode}`
    ),
    date: formatDateShort(
      String(
        raw.createdAt ||
        raw.created_at ||
        batchObj.batchDate ||
        batchObj.batch_date ||
        ""
      )
    ),
    updatedAt: formatDateTimeWib(updatedRaw),
    quantity: Number(raw.item_qty ?? raw.itemQty ?? raw.pcs ?? raw.quantity ?? (itemsArr.length || 1)),
    status: mapTrackingOrOrderStatus(rawTrackingStatus),
    rawTrackingStatus: rawTrackingStatus.toUpperCase(),
    stageIndex: mapTrackingStageIndex(rawTrackingStatus),
    payment: mapInvoicePaymentStatus(rawPaymentStatus),
    total: formatRupiah(totalAmount),
    invoice: String(
      invoiceObj.invoiceNumber ||
      invoiceObj.invoice_number ||
      invoiceObj.id ||
      raw.invoiceId ||
      raw.invoice_id ||
      "-"
    ),
    invoiceId: String(invoiceObj.id || raw.invoiceId || raw.invoice_id || ""),
    whName: String(
      trackingObj.warehouseName ||
      trackingObj.whName ||
      batchObj.proxyCoName ||
      `${meta.country} Warehouse`
    ),
    resi: resiList,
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

export function useBuyerBatchDetailQuery(id?: string) {
  return useQuery({
    queryKey: buyerQueryKeys.batchDetail(id || ""),
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<Record<string, unknown>>>(
        `/api/v1/buyer/batches/${encodeURIComponent(id || "")}`
      );
      const raw = (res?.data || res) as Record<string, unknown>;
      return normalizeBackendBatch(raw);
    },
    enabled: Boolean(id),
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
  const batchNumber = batchObj.batchNumber ?? batchObj.batch_number ?? raw.batchNumber ?? raw.batch_number;
  const batchCode = String(
    raw.batchCode ||
    raw.batch_code ||
    batchObj.code ||
    (batchNumber ? `${meta.code}-${String(batchNumber).padStart(3, "0")}` : "BATCH")
  );
  const baseAmount = Number(raw.baseAmount ?? raw.base_amount ?? raw.subtotal ?? raw.amount ?? raw.totalAmount ?? raw.total_amount ?? 0);
  const lateFee = Number(raw.lateFee ?? raw.late_fee ?? raw.penalty ?? raw.penaltyAmount ?? 0);
  const totalAmount = Number(
    raw.totalAmount ?? raw.total_amount ?? raw.total ?? baseAmount + lateFee
  );
  const summary = String(
    raw.title || batchObj.title || raw.description || `Tagihan Batch ${batchCode}`
  );
  const qty = Number(raw.itemQty ?? raw.item_qty ?? raw.quantity ?? 1);

  const breakdown = [
    { label: "Item / Batch", value: summary },
    { label: "Jumlah item", value: `${qty} item` },
  ];
  if (lateFee > 0) {
    breakdown.push({ label: "Denda keterlambatan", value: formatRupiah(lateFee) });
  }
  breakdown.push({ label: "Total Tagihan", value: formatRupiah(totalAmount) });

  return {
    id: String(raw.id || raw.invoiceNumber || raw.invoice_number || `INV-${batchCode}`),
    type: "Batch Payment",
    batch: batchCode,
    country: meta.country,
    flag: meta.flag,
    summary,
    total: formatRupiah(totalAmount),
    due: formatDateShort(
      String(raw.dueDate || raw.due_date || raw.deadline || raw.createdAt || raw.created_at || "")
    ),
    status: mapInvoicePaymentStatus(String(raw.status || "UNPAID")),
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
  amount: string;
  method: string;
  date: string;
  status: "Approved" | "Rejected" | "Pending Verification";
  rejectReason: string;
}

function normalizePaymentAttempt(raw: Record<string, unknown>, idx: number): NormalizedPaymentAttempt {
  const s = String(raw.status || raw.verificationStatus || raw.verification_status || "PENDING").toUpperCase();
  return {
    id: String(raw.id || `attempt-${idx}`),
    amount: formatRupiah(Number(raw.amount || 0)),
    method: String(raw.paymentMethod || raw.payment_method || "BCA"),
    date: formatDateTimeWib(
      String(raw.paymentDate || raw.payment_date || raw.createdAt || raw.created_at || "")
    ),
    status:
      s === "APPROVED" || s === "PAID"
        ? "Approved"
        : s === "REJECTED"
          ? "Rejected"
          : "Pending Verification",
    rejectReason: String(raw.rejectReason || raw.reject_reason || ""),
  };
}

export function useBuyerInvoiceDetailQuery(id?: string) {
  return useQuery({
    queryKey: buyerQueryKeys.invoiceDetail(id || ""),
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<Record<string, unknown>>>(
        `/api/v1/buyer/invoices/${encodeURIComponent(id || "")}`
      );
      return normalizeBackendInvoiceToBill((res?.data || res) as Record<string, unknown>);
    },
    enabled: Boolean(id),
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
      payment_method: "BCA" | "QRIS" | "SEABANK" | "SPAY";
      payment_date?: string;
    }) => {
      const formData = new FormData();
      formData.append("proof", payload.proof);
      formData.append("amount", String(payload.amount));
      formData.append("payment_method", payload.payment_method);
      formData.append("payment_date", payload.payment_date || new Date().toISOString());

      return apiFetch<StandardApiResponse>(
        `/api/v1/buyer/invoices/${encodeURIComponent(payload.invoiceId)}/payments`,
        {
          method: "POST",
          body: formData,
        }
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["buyer", "invoices"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "orders"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "history"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "notifications"] });
    },
  });
}

// ============================================================================
// 5. BUYER TAXES (/api/v1/buyer/taxes)
// ============================================================================

export interface NormalizedTax {
  id: string;
  batch: string;
  country: string;
  flag: string;
  releaseName: string;
  releasePeriod: string;
  totalPc: number;
  tax: string;
  nonPc: string;
  total: string;
  due: string;
  status: PaymentStatus;
  maxCheckoutDate: string;
  breakdownList: Array<{
    item: string;
    country: string;
    qty: number;
    rate: string;
    subtotal: string;
  }>;
}

export function normalizeBackendTax(raw: Record<string, unknown>): NormalizedTax {
  const batchObj = (raw.batch as Record<string, unknown>) || {};
  const countryCode = String(
    raw.countryCode || raw.country_code || batchObj.countryCode || batchObj.country_code || "KR"
  );
  const meta = getCountryMeta(countryCode);
  const batchNumber = batchObj.batchNumber ?? batchObj.batch_number ?? raw.batchNumber ?? raw.batch_number;
  const batchCode = String(
    raw.batchCode ||
    raw.batch_code ||
    batchObj.code ||
    (batchNumber ? `${meta.code}-${String(batchNumber).padStart(3, "0")}` : "BATCH")
  );
  const taxAmount = Number(raw.taxAmount ?? raw.tax_amount ?? raw.amount ?? raw.total ?? 0);
  const nonPcAmount = Number(raw.nonPcAmount ?? raw.non_pc_amount ?? 0);
  const totalAmount = Number(
    raw.totalAmount ?? raw.total_amount ?? taxAmount + nonPcAmount
  );
  const totalPc = Number(raw.totalPc ?? raw.total_pc ?? raw.pcCount ?? raw.quantity ?? 1);

  return {
    id: String(raw.id || `TAX-${batchCode}`),
    batch: batchCode,
    country: meta.country,
    flag: meta.flag,
    releaseName: String(
      raw.releaseName || raw.release_name || batchObj.title || raw.title || `Tagihan Pajak ${batchCode}`
    ),
    releasePeriod: formatDateShort(String(raw.createdAt || raw.created_at || "")),
    totalPc,
    tax: formatRupiah(taxAmount),
    nonPc: formatRupiah(nonPcAmount),
    total: formatRupiah(totalAmount),
    due: formatDateShort(String(raw.dueDate || raw.due_date || raw.deadline || "")),
    status: mapInvoicePaymentStatus(String(raw.status || "UNPAID")),
    maxCheckoutDate: formatDateShort(
      String(raw.maxCheckoutDate || raw.max_checkout_date || "")
    ),
    breakdownList: [
      {
        item: String(batchObj.title || raw.description || `Batch ${batchCode}`),
        country: `${meta.country} (${batchCode})`,
        qty: totalPc,
        rate: formatRupiah(Math.round(taxAmount / Math.max(1, totalPc))),
        subtotal: formatRupiah(totalAmount),
      },
    ],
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
      return extractList<Record<string, unknown>>(res, [
        "taxes",
        "taxInvoices",
        "tax_invoices",
      ]).map(normalizeBackendTax);
    },
    enabled,
  });
}

export function useBuyerTaxDetailQuery(id?: string) {
  return useQuery({
    queryKey: buyerQueryKeys.taxDetail(id || ""),
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<Record<string, unknown>>>(
        `/api/v1/buyer/taxes/${encodeURIComponent(id || "")}`
      );
      return normalizeBackendTax((res?.data || res) as Record<string, unknown>);
    },
    enabled: Boolean(id),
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
      payment_method: "BCA" | "QRIS" | "SEABANK" | "SPAY";
      payment_date?: string;
    }) => {
      const formData = new FormData();
      formData.append("proof", payload.proof);
      formData.append("amount", String(payload.amount));
      formData.append("payment_method", payload.payment_method);
      formData.append("payment_date", payload.payment_date || new Date().toISOString());

      return apiFetch<StandardApiResponse>(
        `/api/v1/buyer/taxes/${encodeURIComponent(payload.taxId)}/payments`,
        {
          method: "POST",
          body: formData,
        }
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["buyer", "taxes"] });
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
      return extractList<Record<string, unknown>>(res, ["batches", "orders"]).map(
        normalizeBackendOrder
      );
    },
    enabled,
  });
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
      return extractList<Record<string, unknown>>(res, ["payments"]).map((raw, idx) => {
        const batchObj = (raw.batch as Record<string, unknown>) || {};
        const countryCode = String(
          raw.countryCode || raw.country_code || batchObj.countryCode || batchObj.country_code || "KR"
        );
        const meta = getCountryMeta(countryCode);
        const batchNumber = batchObj.batchNumber ?? batchObj.batch_number;
        const batchCode = String(
          raw.batchCode ||
          raw.batch_code ||
          batchObj.code ||
          (batchNumber ? `${meta.code}-${String(batchNumber).padStart(3, "0")}` : `PAY-${idx + 1}`)
        );
        const rawStatus = String(raw.status || "APPROVED").toUpperCase();
        return {
          id: String(raw.id || `pay-${idx}`),
          date: formatDateShort(
            String(raw.paymentDate || raw.payment_date || raw.createdAt || raw.created_at || "")
          ),
          type:
            raw.taxInvoiceId || raw.tax_invoice_id || String(raw.type || "").toUpperCase().includes("TAX")
              ? "Tax Payment"
              : "Batch Payment",
          batch: batchCode,
          amount: formatRupiah(Number(raw.amount || 0)),
          method: String(raw.paymentMethod || raw.payment_method || "BCA"),
          status:
            rawStatus === "APPROVED" || rawStatus === "PAID"
              ? "Approved"
              : rawStatus === "REJECTED"
                ? "Rejected"
                : "Pending Verification",
        };
      });
    },
    enabled,
  });
}

// ============================================================================
// 7. BUYER NOTIFICATIONS & PUBLIC CONTENT (/api/v1/buyer/notifications & /api/v1/content)
// ============================================================================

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
      return extractList<Record<string, unknown>>(res, ["notifications"]).map((n, idx) => ({
        id: String(n.id || `notif-${idx}`),
        title: String(n.title || "Update Pesanan"),
        detail: String(n.message || n.body || n.detail || ""),
        time: formatDateTimeWib(String(n.createdAt || n.created_at || "")),
        type: String(n.type || "invoice").toLowerCase(),
        unread: !(n.isRead ?? n.is_read ?? false),
      }));
    },
    enabled,
  });
}

export function useUnreadNotificationsCountQuery(enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.unreadCount,
    queryFn: async () => {
      const res = await apiFetch<
        StandardApiResponse<{ unread_count?: number; unreadCount?: number; count?: number }>
      >("/api/v1/buyer/notifications/unread-count");
      return (
        res?.data?.unread_count ??
        res?.data?.unreadCount ??
        res?.data?.count ??
        0
      );
    },
    enabled,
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
        q?: string;
        a?: string;
      }>(res, ["faqs", "faq"]);
      return list.map(
        (item) =>
          [String(item.question || item.q || ""), String(item.answer || item.a || "")] as [
            string,
            string,
          ]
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
