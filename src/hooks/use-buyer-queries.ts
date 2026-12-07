import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  API_BASE_URL,
  ApiError,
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
  poAlbums: (params?: { page?: number; limit?: number }) => ["buyer", "po-albums", params] as const,
  pushVapidKey: ["buyer", "push", "vapid-public-key"] as const,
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

      const requestBody = JSON.stringify({
        provider: "google",
        callbackURL,
        disableRedirect: true,
      });

      let res = await fetch("/ceciz-go-post", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "include",
        body: requestBody,
      });

      // Fallback langsung ke backend jika proxy rewrite Vercel terkena rate limit 429 IP bersama
      if (res.status === 429) {
        try {
          res = await fetch(`${API_BASE_URL.replace(/\/$/, "")}/api/auth/sign-in/social`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            credentials: "include",
            body: requestBody,
          });
        } catch {
          // Gunakan response awal jika diblokir ekstensi
        }
      }

      if (!res.ok) {
        if (res.status === 429) {
          throw new Error(
            "Terlalu banyak klik login dalam beberapa detik. Tunggu 10 detik lalu coba lagi."
          );
        }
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
  contact?: string | null;
  phone?: string;
  idLine?: string | null;
  id_line?: string | null;
  lineId?: string;
  lineDn?: string;
  lineGroup?: "GO_1" | "GO_2" | null;
  line_group?: "GO_1" | "GO_2" | null;
  address?: string | null;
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
  approvalStatus?: "UNSUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";
  approval_status?: "UNSUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";
  approvalRejectReason?: string | null;
  approval_reject_reason?: string | null;
  approvalSubmittedAt?: string | null;
  approval_submitted_at?: string | null;
  approvedAt?: string | null;
  image?: string | null;
}

export function flattenBuyerProfile(raw: unknown): BackendBuyerProfile {
  if (!raw || typeof raw !== "object") return {};
  const root = raw as Record<string, unknown>;
  const d =
    "data" in root && root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;

  const sources: Record<string, unknown>[] = [];
  for (const nestedKey of ["user", "buyer", "profile", "buyerProfile", "buyer_profile"]) {
    const sub = d[nestedKey];
    if (sub && typeof sub === "object" && !Array.isArray(sub)) {
      sources.push(sub as Record<string, unknown>);
    }
  }
  sources.push(d);

  const merged: Record<string, unknown> = {};
  for (const src of sources) {
    for (const [k, v] of Object.entries(src)) {
      if (v === null || v === undefined) continue;
      if (typeof v === "object") continue;
      if (typeof v === "string" && v.trim() === "" && merged[k] !== undefined) continue;
      merged[k] = v;
    }
  }
  return merged as BackendBuyerProfile;
}

export function useBuyerProfileQuery(enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.profile,
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<BackendBuyerProfile> | BackendBuyerProfile>(
        "/api/v1/buyer/me"
      );
      return flattenBuyerProfile(res);
    },
    enabled,
    retry: false,
    staleTime: 1000 * 30,
    refetchInterval: (query) => {
      const data = query.state.data;
      const status = (data?.approvalStatus || data?.approval_status || "").toUpperCase();
      const hasSubmitted = Boolean(
        data?.idLine ||
        data?.id_line ||
        data?.lineId ||
        data?.approvalSubmittedAt ||
        data?.approval_submitted_at ||
        data?.isOnboarded ||
        data?.is_onboarded
      );
      return status === "PENDING" && hasSubmitted ? 15000 : false;
    },
  });
}

export function useUpdateBuyerProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name?: string;
      contact?: string | null;
      idLine?: string | null;
      lineGroup?: "GO_1" | "GO_2" | null;
      address?: string | null;
    }) => {
      const cleanPayload = Object.fromEntries(
        Object.entries(payload).filter(([, v]) => v !== undefined)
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
  batchNumber: number | null;
  countryCode: string;
  country: string;
  flag: string;
  title: string;
  description: string;
  batchDate: string;
  status: string;
  priceStatus: "PENDING" | "AVAILABLE";
  priceLabel: string;
  canOrder: boolean;
}

export function normalizeBackendBatch(raw: Record<string, unknown>): NormalizedBatch {
  const countryCode = String(raw.countryCode || raw.country_code || "KR");
  const meta = getCountryMeta(countryCode);
  const rawBatchNum = raw.batchNumber ?? raw.batch_number;
  const batchNumber =
    rawBatchNum !== undefined && rawBatchNum !== null && !Number.isNaN(Number(rawBatchNum))
      ? Number(rawBatchNum)
      : null;
  const code = String(
    raw.batchCode ||
    raw.batch_code ||
    raw.code ||
    (batchNumber !== null ? `${meta.code}-${String(batchNumber).padStart(3, "0")}` : raw.id || "BATCH")
  );
  const priceStatusRaw = String(raw.price_status || raw.priceStatus || "AVAILABLE").toUpperCase();
  const priceStatus: "PENDING" | "AVAILABLE" = priceStatusRaw === "PENDING" ? "PENDING" : "AVAILABLE";

  return {
    id: String(raw.id || code),
    code,
    batchNumber,
    countryCode: meta.code,
    country: meta.country,
    flag: meta.flag,
    title: String(raw.title || `Group Order ${code}`),
    description: String(raw.description || `Batch pre-order ${meta.country}`),
    batchDate: formatDateShort(
      String(raw.batchDate || raw.batch_date || raw.createdAt || raw.created_at || "")
    ),
    status: String(raw.status || "OPEN").toUpperCase(),
    priceStatus,
    priceLabel: String(
      raw.price_label || raw.priceLabel || (priceStatus === "PENDING" ? "Harga belum tersedia" : "")
    ),
    canOrder: raw.can_order !== undefined ? Boolean(raw.can_order) : String(raw.status || "OPEN").toUpperCase() === "OPEN",
  };
}

export function mapTrackingOrOrderStatus(rawStatus?: string): OrderStatus {
  const s = (rawStatus || "").toUpperCase();
  if (s === "CANCELLED") return "Cancelled";
  if (s === "DONE" || s === "COMPLETED" || s === "DISTRIBUTED" || s === "DELIVERED") {
    return "Completed";
  }
  if (s === "BISA_DI_CO" || s === "READY") {
    return "Ready";
  }
  if (s === "ARRIVED_WH_INA" || s === "ARRIVED" || s === "ARRIVED_INA" || s === "ARRIVED_INDONESIA" || s === "INA_WAREHOUSE") {
    return "Arrived Indonesia";
  }
  if (s === "OTW_INA" || s === "OTW_INDONESIA" || s === "SHIPPING" || s === "IN_TRANSIT") {
    return "OTW Indonesia";
  }
  if (
    s === "ARRIVED_WH_LUAR" ||
    s === "AT_WH" ||
    s === "ARRIVED_WH" ||
    s === "ARRIVED_WAREHOUSE" ||
    s === "WAREHOUSE" ||
    s === "AT_WAREHOUSE"
  ) {
    return "Arrived Warehouse";
  }
  if (s === "ON_SELLER_HAND") {
    return "On Seller Hand";
  }
  if (s === "OPEN") return "Open";
  return "Ordered";
}

export function mapTrackingStageIndex(rawStatus?: string): number {
  const s = (rawStatus || "").toUpperCase();
  if (s === "DONE" || s === "COMPLETED" || s === "DISTRIBUTED") return 6;
  if (s === "BISA_DI_CO" || s === "READY") return 5;
  if (s === "ARRIVED_WH_INA" || s === "ARRIVED" || s === "ARRIVED_INA" || s === "ARRIVED_INDONESIA") return 4;
  if (s === "OTW_INA" || s === "OTW_INDONESIA") return 3;
  if (s === "ARRIVED_WH_LUAR" || s === "AT_WH" || s === "ARRIVED_WH" || s === "ARRIVED_WAREHOUSE") return 2;
  if (s === "ON_SELLER_HAND" || s === "OTW_WH") return 1;
  return 0; // PO / PENDING / CONFIRMED / ORDERED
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

export interface CheckoutLinksData {
  googleFormUrl: string | null;
  shopeeCheckoutUrl: string | null;
  checkoutStartDate: string | null;
  checkoutEndDate: string | null;
  googleFormOpen: boolean;
  shopeeOpen: boolean;
}

export interface NormalizedOrderItemDetail {
  itemName: string;
  qty: number;
  hargaPerBuyer: number | null;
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
  orderStatus: string;
  rawTrackingStatus: string;
  stageIndex: number;
  payment: PaymentStatus;
  total: string;
  totalNumber: number;
  deadlinePayment: string;
  invoice: string;
  invoiceId: string;
  whName: string;
  boxNo: string;
  notes: string;
  resi: string[];
  itemDetails: NormalizedOrderItemDetail[];
  checkoutLinks: CheckoutLinksData | null;
}

export function normalizeBackendOrder(raw: Record<string, unknown>): NormalizedOrder {
  const batchObj = (raw.batch as Record<string, unknown>) || {};
  const trackingObj =
    (raw.tracking as Record<string, unknown>) ||
    (batchObj.tracking as Record<string, unknown>) ||
    {};
  const invoiceObj =
    (raw.invoice_summary as Record<string, unknown>) ||
    (raw.invoice as Record<string, unknown>) ||
    {};

  const rawItemDetails = Array.isArray(invoiceObj.itemDetail)
    ? (invoiceObj.itemDetail as Record<string, unknown>[])
    : Array.isArray(raw.items)
      ? (raw.items as Record<string, unknown>[])
      : Array.isArray(batchObj.items)
        ? (batchObj.items as Record<string, unknown>[])
        : [];

  const itemDetails: NormalizedOrderItemDetail[] = rawItemDetails.map((it) => ({
    itemName: String(it.item_name || it.description || it.title || it.name || "Item"),
    qty: Number(it.qty ?? it.pcs ?? 1),
    hargaPerBuyer:
      it.harga_per_buyer !== undefined && it.harga_per_buyer !== null
        ? Number(it.harga_per_buyer)
        : null,
  }));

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

  const rawOrderStatus = String(raw.order_status || raw.orderStatus || "").toUpperCase();
  const rawTrackingStatus = String(
    trackingObj.trackingStatus ||
    trackingObj.tracking_status ||
    trackingObj.status ||
    raw.tracking_status ||
    raw.trackingStatus ||
    batchObj.trackingStatus ||
    batchObj.tracking_status ||
    rawOrderStatus ||
    (raw.invoice_status === "PAID" ? "DONE" : "") ||
    raw.status ||
    "PO"
  );

  const rawPaymentStatus = String(
    invoiceObj.invoiceStatus ||
    invoiceObj.invoice_status ||
    invoiceObj.status ||
    raw.invoice_status ||
    raw.invoiceStatus ||
    raw.paymentStatus ||
    raw.payment_status ||
    "UNPAID"
  );

  const totalAmount =
    Number(
      invoiceObj.total_amount ??
      invoiceObj.totalAmount ??
      invoiceObj.amount ??
      raw.total_amount ??
      raw.totalAmount ??
      raw.totalPrice ??
      raw.total_price ??
      raw.hargaJualPerBuyer ??
      raw.amount ??
      0
    ) || 0;

  const itemDescriptions = itemDetails
    .map((it) => it.itemName)
    .filter(Boolean)
    .join(", ");

  const rawResi =
    trackingObj.resi_number ??
    trackingObj.resiNumber ??
    trackingObj.trackingNumber ??
    trackingObj.tracking_number ??
    raw.resi_number ??
    raw.resiNumber ??
    raw.resi;

  const resiList = Array.isArray(rawResi)
    ? rawResi.map(String).filter(Boolean)
    : rawResi
      ? [String(rawResi)]
      : [];

  const updatedRaw = String(
    trackingObj.updated_at ||
    trackingObj.updatedAt ||
    raw.updated_at ||
    raw.updatedAt ||
    raw.created_at ||
    raw.createdAt ||
    ""
  );

  const rawCheckoutLinks = (raw.checkout_links || trackingObj.checkout_links) as
    | Record<string, unknown>
    | null
    | undefined;

  const checkoutLinks: CheckoutLinksData | null =
    rawCheckoutLinks && typeof rawCheckoutLinks === "object"
      ? {
        googleFormUrl: rawCheckoutLinks.google_form_url
          ? String(rawCheckoutLinks.google_form_url)
          : null,
        shopeeCheckoutUrl: rawCheckoutLinks.shopee_checkout_url
          ? String(rawCheckoutLinks.shopee_checkout_url)
          : null,
        checkoutStartDate: rawCheckoutLinks.checkout_start_date
          ? String(rawCheckoutLinks.checkout_start_date)
          : null,
        checkoutEndDate: rawCheckoutLinks.checkout_end_date
          ? String(rawCheckoutLinks.checkout_end_date)
          : null,
        googleFormOpen: Boolean(rawCheckoutLinks.google_form_open),
        shopeeOpen: Boolean(rawCheckoutLinks.shopee_open),
      }
      : null;

  const isJpPendingPrice =
    meta.code === "JP" && totalAmount <= 0 && Boolean(invoiceObj.id || raw.invoice_summary);

  return {
    id: String(raw.id || batchCode),
    batchId: String(raw.batch_id || raw.batchId || batchObj.id || ""),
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
        raw.created_at ||
        raw.createdAt ||
        batchObj.batchDate ||
        batchObj.batch_date ||
        ""
      )
    ),
    updatedAt: formatDateTimeWib(updatedRaw),
    quantity: Number(
      raw.item_qty ?? raw.itemQty ?? raw.pcs ?? raw.quantity ?? (itemDetails.reduce((acc, it) => acc + it.qty, 0) || 1)
    ),
    status: mapTrackingOrOrderStatus(rawTrackingStatus),
    orderStatus: rawOrderStatus || "PENDING",
    rawTrackingStatus: rawTrackingStatus.toUpperCase(),
    stageIndex: mapTrackingStageIndex(rawTrackingStatus),
    payment: isJpPendingPrice ? "Menunggu Harga" : mapInvoicePaymentStatus(rawPaymentStatus),
    total: isJpPendingPrice ? "Menunggu Harga" : formatRupiah(totalAmount),
    totalNumber: totalAmount,
    deadlinePayment: formatDateShort(
      String(invoiceObj.deadlinePayment || invoiceObj.deadline_payment || raw.deadline_payment || "")
    ),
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
      raw.wh_name ||
      trackingObj.wh_name ||
      trackingObj.warehouseName ||
      trackingObj.whName ||
      batchObj.proxyCoName ||
      `${meta.country} Warehouse`
    ),
    boxNo: String(raw.box_no || trackingObj.box_no || ""),
    notes: String(raw.notes || trackingObj.notes || ""),
    resi: resiList,
    itemDetails,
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

  const available = raw.available !== undefined ? Boolean(raw.available) : true;
  const priceStatusRaw = String(raw.price_status || raw.priceStatus || (available ? "AVAILABLE" : "PENDING")).toUpperCase();
  const priceStatus: "PENDING" | "AVAILABLE" =
    !available || priceStatusRaw === "PENDING" ? "PENDING" : "AVAILABLE";

  const baseAmount = Number(
    raw.total_amount ?? raw.totalAmount ?? raw.baseAmount ?? raw.base_amount ?? raw.subtotal ?? raw.amount ?? 0
  );
  const penaltyAmount = Number(
    raw.penalty_amount ?? raw.lateFee ?? raw.late_fee ?? raw.penalty ?? raw.penaltyAmount ?? 0
  );
  const penaltyWaived = Boolean(raw.penalty_waived ?? raw.penaltyWaived ?? false);
  const amountDue = Number(raw.amount_due ?? raw.amountDue ?? baseAmount + (penaltyWaived ? 0 : penaltyAmount));
  const totalPaid = Number(raw.total_paid ?? raw.totalPaid ?? 0);
  const remainingAmount = Number(
    raw.remaining_amount ?? raw.remainingAmount ?? Math.max(amountDue - totalPaid, 0)
  );

  const summary = String(
    raw.title || batchObj.title || raw.description || `Tagihan Batch ${batchCode}`
  );

  const rawItemDetails = Array.isArray(raw.item_detail)
    ? (raw.item_detail as Record<string, unknown>[])
    : [];

  const breakdown: { label: string; value: string }[] = [
    { label: "Batch", value: summary },
  ];

  if (rawItemDetails.length > 0) {
    for (const item of rawItemDetails) {
      const name = String(item.item_name || "Item");
      const qty = Number(item.qty ?? 1);
      const price = item.harga_per_buyer !== undefined && item.harga_per_buyer !== null
        ? formatRupiah(Number(item.harga_per_buyer))
        : "Menunggu harga";
      breakdown.push({ label: `${name} (×${qty})`, value: price });
    }
  } else {
    breakdown.push({ label: "Subtotal Tagihan", value: priceStatus === "PENDING" ? "Menunggu harga" : formatRupiah(baseAmount) });
  }

  if (penaltyAmount > 0 && !penaltyWaived) {
    breakdown.push({ label: "Denda keterlambatan", value: formatRupiah(penaltyAmount) });
  } else if (penaltyWaived) {
    breakdown.push({ label: "Denda keterlambatan", value: "Dibebaskan (Waived)" });
  }

  if (totalPaid > 0) {
    breakdown.push({ label: "Sudah dibayar", value: formatRupiah(totalPaid) });
    breakdown.push({ label: "Sisa tagihan", value: formatRupiah(remainingAmount) });
  }

  const rawStatus = String(raw.invoice_status || raw.invoiceStatus || raw.status || "UNPAID");

  return {
    id: String(raw.id || raw.invoiceNumber || raw.invoice_number || `INV-${batchCode}`),
    type: "Batch Payment",
    batch: batchCode,
    country: meta.country,
    flag: meta.flag,
    summary,
    total: priceStatus === "PENDING" ? "Menunggu Harga" : formatRupiah(amountDue),
    amountDueNumber: amountDue,
    remainingAmount: priceStatus === "PENDING" ? "Menunggu Harga" : formatRupiah(remainingAmount),
    remainingAmountNumber: remainingAmount,
    penaltyAmount: formatRupiah(penaltyAmount),
    penaltyAmountNumber: penaltyAmount,
    penaltyWaived,
    available,
    priceStatus,
    due: formatDateShort(
      String(raw.deadline_payment || raw.deadlinePayment || raw.dueDate || raw.due_date || raw.deadline || "")
    ),
    status: priceStatus === "PENDING" ? "Menunggu Harga" : mapInvoicePaymentStatus(rawStatus),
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
  proofUrl: string;
}

function normalizePaymentAttempt(raw: Record<string, unknown>, idx: number): NormalizedPaymentAttempt {
  const s = String(
    raw.taxVerificationStatus ||
    raw.tax_verification_status ||
    raw.verificationStatus ||
    raw.verification_status ||
    raw.status ||
    "PENDING"
  ).toUpperCase();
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
    proofUrl: String(raw.taxPaymentProofUrl || raw.paymentProofUrl || raw.payment_proof_url || ""),
  };
}

export function useBuyerInvoiceDetailQuery(id?: string) {
  return useQuery({
    queryKey: buyerQueryKeys.invoiceDetail(id || ""),
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<Record<string, unknown>>>(
        `/api/v1/buyer/invoices/${encodeURIComponent(id || "")}`
      );
      const raw = (res?.data || res) as Record<string, unknown>;
      if (raw && raw.available === false) {
        return normalizeBackendInvoiceToBill({
          id: id || "INV",
          available: false,
          price_status: "PENDING",
          title: String(raw.message || "Menunggu konfirmasi harga dari admin"),
        });
      }
      return normalizeBackendInvoiceToBill(raw);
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
  penalty: string;
  penaltyNumber: number;
  nonPc: string;
  total: string;
  amountDueNumber: number;
  totalPaid: string;
  totalPaidNumber: number;
  remaining: string;
  remainingNumber: number;
  due: string;
  status: PaymentStatus;
  latestPaymentStatus: "PENDING" | "APPROVED" | "REJECTED" | null;
  rejectReason: string;
  showCheckoutReminder: boolean;
  maxCheckoutDate: string;
  payments: NormalizedPaymentAttempt[];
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
  const rawBreakdown = Array.isArray(raw.breakdown_detail)
    ? (raw.breakdown_detail as Record<string, unknown>[])
    : [];

  const firstBreakdown = rawBreakdown[0];
  const countryCode = String(
    firstBreakdown?.country ||
    raw.countryCode ||
    raw.country_code ||
    batchObj.countryCode ||
    batchObj.country_code ||
    "KR"
  );
  const meta = getCountryMeta(countryCode);
  const batchNumber =
    firstBreakdown?.batch_number ??
    batchObj.batchNumber ??
    batchObj.batch_number ??
    raw.batchNumber ??
    raw.batch_number;
  const batchCode = String(
    raw.batchCode ||
    raw.batch_code ||
    batchObj.code ||
    (batchNumber ? `${meta.code}-${String(batchNumber).padStart(3, "0")}` : raw.release_name || "TAX")
  );

  const taxInvoiceTotal = Number(
    raw.tax_invoice_total ?? raw.taxAmount ?? raw.tax_amount ?? raw.amount ?? raw.total ?? 0
  );
  const penaltyAmount = Number(raw.penalty_amount ?? raw.penaltyAmount ?? 0);
  const nonPcAmount = Number(raw.nonPcAmount ?? raw.non_pc_amount ?? 0);
  const amountDue = Number(
    raw.amount_due ?? raw.amountDue ?? raw.totalAmount ?? raw.total_amount ?? taxInvoiceTotal + penaltyAmount + nonPcAmount
  );
  const totalPaid = Number(raw.total_paid ?? raw.totalPaid ?? 0);
  const remainingAmount = Number(
    raw.remaining_amount ?? raw.remainingAmount ?? Math.max(amountDue - totalPaid, 0)
  );

  const breakdownList =
    rawBreakdown.length > 0
      ? rawBreakdown.map((b) => {
        const bMeta = getCountryMeta(String(b.country || countryCode));
        const bNum = b.batch_number !== undefined ? `${bMeta.code}-${String(b.batch_number).padStart(3, "0")}` : batchCode;
        return {
          item: String(b.item_desc || b.description || `Batch ${bNum}`),
          country: `${bMeta.country} (${bNum})`,
          qty: Number(b.qty ?? 1),
          rate: formatRupiah(Number(b.rate_tax ?? 0)),
          subtotal: formatRupiah(Number(b.subtotal_tax ?? 0)),
        };
      })
      : [];

  const totalPc =
    breakdownList.length > 0
      ? breakdownList.reduce((acc, item) => acc + item.qty, 0)
      : Number(raw.totalPc ?? raw.total_pc ?? raw.pcCount ?? raw.quantity ?? 0);

  const latestPayRaw = raw.latest_payment_status
    ? (String(raw.latest_payment_status).toUpperCase() as "PENDING" | "APPROVED" | "REJECTED")
    : null;

  const baseStatus = mapInvoicePaymentStatus(String(raw.status || "RELEASED"));
  const effectiveStatus: PaymentStatus =
    baseStatus !== "Paid" && latestPayRaw === "PENDING" ? "Pending Verification" : baseStatus;

  const payments = Array.isArray(raw.payments)
    ? (raw.payments as Record<string, unknown>[]).map(normalizePaymentAttempt)
    : [];

  return {
    id: String(raw.id || `TAX-${batchCode}`),
    batch: batchCode,
    country: meta.country,
    flag: meta.flag,
    releaseName: String(
      raw.release_name || raw.releaseName || batchObj.title || raw.title || `Tagihan Pajak ${batchCode}`
    ),
    releasePeriod: String(
      raw.release_period || raw.releasePeriod || formatDateShort(String(raw.createdAt || raw.created_at || ""))
    ),
    totalPc,
    tax: formatRupiah(taxInvoiceTotal),
    penalty: formatRupiah(penaltyAmount),
    penaltyNumber: penaltyAmount,
    nonPc: formatRupiah(nonPcAmount),
    total: formatRupiah(amountDue),
    amountDueNumber: amountDue,
    totalPaid: formatRupiah(totalPaid),
    totalPaidNumber: totalPaid,
    remaining: formatRupiah(remainingAmount),
    remainingNumber: remainingAmount,
    due: formatDateShort(
      String(raw.deadline_payment || raw.deadlinePayment || raw.dueDate || raw.due_date || raw.deadline || "")
    ),
    status: effectiveStatus,
    latestPaymentStatus: latestPayRaw,
    rejectReason: String(raw.reject_reason || raw.rejectReason || ""),
    showCheckoutReminder: Boolean(raw.show_checkout_reminder ?? raw.showCheckoutReminder ?? false),
    maxCheckoutDate: formatDateShort(
      String(raw.max_checkout_date || raw.maxCheckoutDate || "")
    ),
    payments,
    breakdownList,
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

export function useBuyerTrackingDetailQuery(trackingOrBatchId?: string, enabled = true) {
  return useQuery({
    queryKey: buyerQueryKeys.trackingDetail(trackingOrBatchId || ""),
    queryFn: async () => {
      const res = await apiFetch<StandardApiResponse<Record<string, unknown>>>(
        `/api/v1/buyer/tracking/${encodeURIComponent(trackingOrBatchId || "")}`
      );
      return normalizeBackendOrder((res?.data || res) as Record<string, unknown>);
    },
    enabled: Boolean(trackingOrBatchId) && enabled,
    retry: false,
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
        const invoiceObj = (raw.invoice as Record<string, unknown>) || {};
        const batchObj =
          (invoiceObj.batch as Record<string, unknown>) ||
          (raw.batch as Record<string, unknown>) ||
          {};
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
        const rawStatus = String(
          raw.verification_status || raw.verificationStatus || raw.status || "APPROVED"
        ).toUpperCase();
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

function resolveNotificationTargetPath(n: Record<string, unknown>, rawType: string): string {
  const explicitLink = String(n.link || n.url || n.action_url || n.actionUrl || "").trim();
  if (explicitLink.startsWith("/")) return explicitLink;
  const t = rawType.toLowerCase();
  const orderId = String(n.order_id || n.orderId || "").trim();
  if (t.includes("tax")) return "/invoices";
  if (t.includes("tracking") || t.includes("checkout") || t.includes("ship") || t.includes("arrived")) {
    return "/tracking";
  }
  if (t.includes("payment") || t.includes("invoice") || t.includes("late") || t.includes("overdue") || t.includes("penalty")) {
    return "/payments";
  }
  if (t.includes("order") || t.includes("batch")) {
    return orderId ? `/orders/${orderId}` : "/orders";
  }
  if (t.includes("approv") || t.includes("account") || t.includes("buyer")) {
    return "/profile";
  }
  return "/payments";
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
      return extractList<Record<string, unknown>>(res, ["notifications"]).map((n, idx) => {
        const type = String(n.type || "invoice").toLowerCase();
        return {
          id: String(n.id || `notif-${idx}`),
          title: String(n.title || "Update Pesanan"),
          detail: String(n.message || n.body || n.detail || ""),
          time: formatDateTimeWib(String(n.createdAt || n.created_at || "")),
          type,
          targetPath: resolveNotificationTargetPath(n, type),
          unread: !(n.isRead ?? n.is_read ?? false),
        };
      });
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
  displayText?: string;
  whatsapp?: string;
  email?: string;
  url?: string;
  phone?: string;
}

function normalizeCsContact(raw: unknown): CsContactData | null {
  if (!raw) return null;
  let data: unknown = raw;
  if (typeof raw === "object" && "data" in (raw as Record<string, unknown>)) {
    data = (raw as Record<string, unknown>).data;
  }
  if (!data) return null;

  let rawStr = "";
  let email: string | undefined;
  let explicitUrl: string | undefined;
  let whatsapp: string | undefined;
  let phone: string | undefined;

  if (typeof data === "string") {
    rawStr = data.trim();
  } else if (typeof data === "object") {
    const obj = data as Record<string, unknown>;
    rawStr = String(obj.csContact || obj.cs_contact || obj.contact || obj.value || "").trim();
    if (typeof obj.email === "string" && obj.email.trim()) email = obj.email.trim();
    if (typeof obj.url === "string" && obj.url.trim()) explicitUrl = obj.url.trim();
    if (typeof obj.whatsapp === "string" && obj.whatsapp.trim()) whatsapp = obj.whatsapp.trim();
    if (typeof obj.phone === "string" && obj.phone.trim()) phone = obj.phone.trim();
  }

  let resolvedUrl = explicitUrl;
  let displayText: string | undefined;

  if (rawStr) {
    if (/^https?:\/\//i.test(rawStr)) {
      resolvedUrl = resolvedUrl || rawStr;
    } else if (/^wa\.me\//i.test(rawStr)) {
      resolvedUrl = resolvedUrl || `https://${rawStr}`;
    } else if (/^[\d+\-\s()]{8,}$/.test(rawStr)) {
      const digits = rawStr.replace(/[^\d]/g, "");
      const waDigits = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
      resolvedUrl = resolvedUrl || `https://wa.me/${waDigits}`;
      whatsapp = whatsapp || rawStr;
    } else {
      displayText = rawStr;
      const urlMatch = rawStr.match(/https?:\/\/\S+/i);
      if (urlMatch && !resolvedUrl) {
        resolvedUrl = urlMatch[0];
      }
    }
  }

  if (!resolvedUrl && (whatsapp || phone)) {
    const digits = (whatsapp || phone || "").replace(/[^\d]/g, "");
    if (digits) {
      const waDigits = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
      resolvedUrl = `https://wa.me/${waDigits}`;
    }
  }

  return {
    csContact: rawStr || undefined,
    displayText,
    whatsapp,
    email,
    url: resolvedUrl,
    phone,
  };
}

export function useCsContactQuery() {
  return useQuery<CsContactData | null>({
    queryKey: buyerQueryKeys.csContact,
    queryFn: async () => {
      const res = await apiFetch<
        StandardApiResponse<CsContactData | string> | CsContactData | string
      >("/api/v1/content/cs-contact");
      return normalizeCsContact(res);
    },
    staleTime: 1000 * 60 * 10,
  });
}

// ============================================================================
// 8. BUYER PO ALBUM / CO WEB (READ-ONLY) & WEB PUSH (/api/v1/buyer/po-albums & /push)
// ============================================================================

export interface NormalizedPoAlbum {
  id: string;
  batchCode: string;
  orderType: "PO Album" | "CO Web";
  albumName: string;
  memberName: string;
  qty: number;
  unitPrice: string;
  totalPrice: string;
  dpAmount: string;
  dpMethod: string;
  dpPaid: boolean;
  fpAmount: string;
  fpMethod: string;
  fpPaid: boolean;
  coStatus: string;
  trackingStatus: OrderStatus;
  stageIndex: number;
  notes: string;
  updatedAt: string;
}

export function normalizeBackendPoAlbum(
  raw: Record<string, unknown>,
  idx: number
): NormalizedPoAlbum {
  const qty = Number(raw.qty ?? raw.quantity ?? raw.pcs ?? 1) || 1;
  const unitPriceNum = Number(raw.unitPrice ?? raw.unit_price ?? raw.hargaSatuan ?? raw.price ?? 0) || 0;
  const totalPriceNum =
    Number(raw.totalPrice ?? raw.total_price ?? raw.totalHarga ?? raw.total ?? unitPriceNum * qty) ||
    unitPriceNum * qty;

  const dpNum = Number(raw.dpAmount ?? raw.dp_amount ?? 0) || 0;
  const fpRaw = raw.fpAmount ?? raw.fp_amount;
  const fpNum = fpRaw !== undefined && fpRaw !== null ? Number(fpRaw) : null;

  const rawType = String(raw.orderType || raw.order_type || raw.type || "PO_ALBUM").toUpperCase();
  const rawTrack = String(raw.trackingStatus || raw.tracking_status || "PO");

  return {
    id: String(raw.id || `po-album-${idx}`),
    batchCode: String(raw.batchCode || raw.batch_code || raw.batchNumber || raw.batch || "-"),
    orderType: rawType.includes("CO") ? "CO Web" : "PO Album",
    albumName: String(
      raw.albumName || raw.album_name || raw.itemName || raw.item_name || raw.title || "PO Album"
    ),
    memberName: String(raw.memberName || raw.member_name || raw.fixMember || raw.fix_member || ""),
    qty,
    unitPrice: formatRupiah(unitPriceNum),
    totalPrice: formatRupiah(totalPriceNum),
    dpAmount: dpNum > 0 ? formatRupiah(dpNum) : "-",
    dpMethod: String(raw.dpMethod || raw.dp_method || "-"),
    dpPaid: Boolean(raw.dpPaid ?? raw.dp_paid ?? raw.isDpPaid ?? false),
    fpAmount: fpNum !== null && fpNum > 0 ? formatRupiah(fpNum) : "Menunggu info Admin",
    fpMethod: String(raw.fpMethod || raw.fp_method || "-"),
    fpPaid: Boolean(raw.fpPaid ?? raw.fp_paid ?? raw.isFpPaid ?? false),
    coStatus: String(raw.coStatus || raw.co_status || raw.status || ""),
    trackingStatus: mapTrackingOrOrderStatus(rawTrack),
    stageIndex: mapTrackingStageIndex(rawTrack),
    notes: String(raw.notes || raw.note || raw.catatan || ""),
    updatedAt: formatDateTimeWib(String(raw.updatedAt || raw.updated_at || raw.createdAt || raw.created_at || "")),
  };
}

export function useBuyerPoAlbumsQuery(
  params?: { page?: number; limit?: number },
  enabled = true
) {
  return useQuery<{ items: NormalizedPoAlbum[]; endpointUnavailable: boolean }>({
    queryKey: buyerQueryKeys.poAlbums(params),
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params?.page) search.set("page", String(params.page));
      if (params?.limit) search.set("limit", String(params.limit));
      const qs = search.toString();
      try {
        const res = await apiFetch<unknown>(`/api/v1/buyer/po-albums${qs ? `?${qs}` : ""}`);
        const items = extractList<Record<string, unknown>>(res, [
          "poAlbums",
          "po_albums",
          "albums",
        ]).map(normalizeBackendPoAlbum);
        return { items, endpointUnavailable: false };
      } catch (err) {
        if (err instanceof ApiError && (err.status === 404 || err.status === 501)) {
          return { items: [], endpointUnavailable: true };
        }
        throw err;
      }
    },
    enabled,
    retry: false,
  });
}

export function useVapidPublicKeyQuery(enabled = true) {
  return useQuery<string>({
    queryKey: buyerQueryKeys.pushVapidKey,
    queryFn: async () => {
      const res = await apiFetch<
        StandardApiResponse<{ vapid_public_key?: string; vapidPublicKey?: string }>
      >("/api/v1/buyer/push/vapid-public-key");
      return res?.data?.vapid_public_key || res?.data?.vapidPublicKey || "";
    },
    enabled,
    retry: false,
    staleTime: 1000 * 60 * 30,
  });
}

export function useSubscribePushMutation() {
  return useMutation({
    mutationFn: async (payload: {
      endpoint: string;
      p256dh: string;
      auth: string;
      user_agent?: string;
    }) => {
      return apiFetch<StandardApiResponse>("/api/v1/buyer/push/subscribe", {
        method: "POST",
        body: JSON.stringify({
          endpoint: payload.endpoint,
          p256dh: payload.p256dh,
          auth: payload.auth,
          ...(payload.user_agent ? { user_agent: payload.user_agent } : {}),
        }),
      });
    },
  });
}

export function useUnsubscribePushMutation() {
  return useMutation({
    mutationFn: async (endpoint: string) => {
      return apiFetch<StandardApiResponse>("/api/v1/buyer/push/subscribe", {
        method: "DELETE",
        body: JSON.stringify({ endpoint }),
      });
    },
  });
}
