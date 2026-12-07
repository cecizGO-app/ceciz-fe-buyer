const DEFAULT_LOCAL_API = "http://localhost:3005";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_AUTH_URL ||
  (import.meta.env.DEV ? DEFAULT_LOCAL_API : "")
).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Array<{ field?: string; message?: string }>;

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    details?: Array<{ field?: string; message?: string }>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface StandardApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field?: string; message?: string }>;
  };
}

function buildRequestUrl(endpoint: string): string {
  if (endpoint.startsWith("http")) return endpoint;
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  if (!API_BASE_URL) return cleanEndpoint;
  return `${API_BASE_URL}${cleanEndpoint}`;
}

function extractErrorPayload(payload: unknown, response: Response): {
  code: string;
  message: string;
  details?: Array<{ field?: string; message?: string }>;
} {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (obj.error && typeof obj.error === "object") {
      const errObj = obj.error as Record<string, unknown>;
      const details = Array.isArray(errObj.details)
        ? (errObj.details as Array<{ field?: string; message?: string }>)
        : undefined;
      const detailText =
        details && details.length > 0
          ? details.map((d) => d.message).filter(Boolean).join(", ")
          : "";
      const baseMsg =
        typeof errObj.message === "string" && errObj.message
          ? errObj.message
          : `Request gagal (${response.status})`;
      const message =
        detailText && baseMsg === "Validasi gagal"
          ? `${baseMsg}: ${detailText}`
          : baseMsg;
      return {
        code: typeof errObj.code === "string" ? errObj.code : `HTTP_${response.status}`,
        message,
        details,
      };
    }
    if (typeof obj.message === "string" && obj.message) {
      return {
        code: typeof obj.code === "string" ? obj.code : `HTTP_${response.status}`,
        message: obj.message,
      };
    }
    if (typeof obj.error === "string" && obj.error) {
      return {
        code: `HTTP_${response.status}`,
        message: obj.error,
      };
    }
  }

  return {
    code: `HTTP_${response.status}`,
    message: `Request gagal (${response.status} ${response.statusText})`,
  };
}

/**
 * Helper fetch utama ke ceciz-backend.
 * Otomatis menyertakan `credentials: "include"` untuk cookie sesi Better Auth.
 */
export async function apiFetch<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = buildRequestUrl(endpoint);
  const isFormData = options.body instanceof FormData;

  const headers = new Headers(options.headers);
  if (!isFormData && !headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw new ApiError(
      "Tidak dapat terhubung ke server CECIZ GO. Periksa koneksi internet atau status backend.",
      0,
      "NETWORK_ERROR"
    );
  }

  let payload: unknown = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const parsed = extractErrorPayload(payload, response);
    throw new ApiError(parsed.message, response.status, parsed.code, parsed.details);
  }

  return payload as T;
}

export function formatRupiah(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null) return "Rp 0";
  if (typeof amount === "string") {
    if (amount.trim().startsWith("Rp")) return amount;
    const parsed = Number(amount.replace(/[^\d.-]/g, ""));
    if (Number.isNaN(parsed)) return amount;
    return `Rp ${Math.round(parsed).toLocaleString("id-ID")}`;
  }
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

export function getCountryMeta(codeOrName?: string): {
  code: string;
  country: string;
  flag: string;
} {
  const upper = (codeOrName || "KR").toUpperCase();
  if (upper === "CH" || upper === "CHINA") {
    return { code: "CH", country: "China", flag: "🇨🇳" };
  }
  if (upper === "JP" || upper === "JAPAN") {
    return { code: "JP", country: "Japan", flag: "🇯🇵" };
  }
  if (upper === "TH" || upper === "THAILAND") {
    return { code: "TH", country: "Thailand", flag: "🇹🇭" };
  }
  if (upper === "INA" || upper === "ID" || upper === "INDONESIA") {
    return { code: "INA", country: "Indonesia", flag: "🇮🇩" };
  }
  return { code: "KR", country: "Korea", flag: "🇰🇷" };
}

export function formatDateShort(dateInput?: string | Date | null): string {
  if (!dateInput) return "-";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleDateString("en-GB", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTimeWib(dateInput?: string | Date | null): string {
  if (!dateInput) return "-";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return (
    d.toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB"
  );
}

/**
 * Returns today's YYYY-MM-DD date string in Asia/Jakarta (WIB) calendar.
 */
export function getTodayWibDateString(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Converts a YYYY-MM-DD WIB calendar date string to an explicit WIB ISO timestamp
 * so backend z.coerce.date() never shifts calendar dates across UTC midnight boundaries.
 */
export function wibDateStringToIso(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date().toISOString();
  }
  return `${dateStr}T12:00:00+07:00`;
}
