export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_AUTH_URL ||
  "https://ceciz-backend.vercel.app";

export class ApiError extends Error {
  status: number;
  code?: string;
  errors?: Array<{ field?: string; message?: string }>;

  constructor(
    message: string,
    status: number,
    errors?: Array<{ field?: string; message?: string }>,
    code?: string
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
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
}

/**
 * Helper fetch utama ke ceciz-backend.
 * Otomatis menyertakan `credentials: "include"` untuk mengirim cookie `__Secure-better-auth.session_token`.
 */
export async function apiFetch<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const primaryUrl = endpoint.startsWith("http")
    ? endpoint
    : `${API_BASE_URL.replace(/\/$/, "")}${cleanEndpoint}`;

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
    response = await fetch(primaryUrl, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch (err) {
    // Fallback ke proxy lokal jika request langsung terhalang ekstensi jaringan
    if (!endpoint.startsWith("http") && typeof window !== "undefined") {
      response = await fetch(cleanEndpoint, {
        ...options,
        headers,
        credentials: "include",
      });
    } else {
      throw err;
    }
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
    const errObj = payload as
      | {
          message?: string;
          error?:
            | string
            | {
                code?: string;
                message?: string;
                details?: Array<{ field?: string; message?: string }>;
              };
          errors?: Array<{ field?: string; message?: string }>;
        }
      | null;

    const nestedError =
      errObj?.error && typeof errObj.error === "object" ? errObj.error : null;

    const errMessage =
      nestedError?.message ||
      errObj?.message ||
      (typeof errObj?.error === "string" ? errObj.error : undefined) ||
      `Request gagal (${response.status} ${response.statusText})`;

    const errDetails = nestedError?.details || errObj?.errors;
    throw new ApiError(errMessage, response.status, errDetails, nestedError?.code);
  }

  return payload as T;
}

/**
 * Helper format mata uang Rupiah
 */
export function formatRupiah(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null) return "Rp 0";
  if (typeof amount === "string") {
    if (amount.trim().startsWith("Rp")) return amount;
    const parsed = Number(amount.replace(/[^\d.-]/g, ""));
    if (Number.isNaN(parsed)) return amount;
    return `Rp ${parsed.toLocaleString("id-ID")}`;
  }
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

/**
 * Helper kode negara ke nama & bendera
 */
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

/**
 * Helper format tanggal ke "18 Okt 2026"
 */
export function formatDateShort(dateInput?: string | Date | null): string {
  if (!dateInput) return "-";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleDateString("en-GB", {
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
