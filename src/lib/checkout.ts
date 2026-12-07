export interface BackendCheckoutLinks {
  google_form_url: string | null;
  shopee_checkout_url: string | null;
  checkout_start_date: string | null;
  checkout_end_date: string | null;
  google_form_open: boolean;
  shopee_open: boolean;
}

export function isSafeHttpsUrl(url?: string | null): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function toWibDateOnly(input?: string | Date | null): string | null {
  if (!input) return null;
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function isCheckoutPeriodOpen(
  links: BackendCheckoutLinks | null | undefined,
  nowDateStr: string
): boolean {
  if (!links) return false;
  const start = toWibDateOnly(links.checkout_start_date);
  const end = toWibDateOnly(links.checkout_end_date);
  if (start && nowDateStr < start) return false;
  if (end && nowDateStr > end) return false;
  return true;
}

export function canCheckoutWithLinks(
  links: BackendCheckoutLinks | null | undefined,
  confirmed: boolean,
  nowDateStr: string
): boolean {
  if (!links || !confirmed) return false;
  return (
    links.google_form_open &&
    links.shopee_open &&
    isCheckoutPeriodOpen(links, nowDateStr) &&
    isSafeHttpsUrl(links.google_form_url) &&
    isSafeHttpsUrl(links.shopee_checkout_url)
  );
}
