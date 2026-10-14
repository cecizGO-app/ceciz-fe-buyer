export type CheckoutConfig = {
  formUrl: string;
  shopeeUrl: string;
  formOpen: boolean;
  shopeeOpen: boolean;
  starts: string;
  ends: string;
};

export const initialCheckout: CheckoutConfig = {
  formUrl: "https://forms.gle/cecizgo-demo-checkout",
  shopeeUrl: "https://shopee.co.id/cecizgo.official",
  formOpen: true,
  shopeeOpen: true,
  starts: "2026-10-12",
  ends: "2026-10-25",
};

export function validLink(url: string, kind: "form" | "shopee") {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    return kind === "form"
      ? parsed.hostname === "forms.gle" ||
          (parsed.hostname === "docs.google.com" && parsed.pathname.startsWith("/forms/"))
      : parsed.hostname === "shopee.co.id" ||
          parsed.hostname.endsWith(".shopee.co.id") ||
          parsed.hostname === "shope.ee" ||
          parsed.hostname === "s.shopee.co.id";
  } catch {
    return false;
  }
}

export function periodOpen(config: CheckoutConfig, now: string) {
  return now >= config.starts && now <= config.ends;
}

export function canCheckout(config: CheckoutConfig, confirmed: boolean, now: string) {
  return (
    confirmed &&
    config.formOpen &&
    config.shopeeOpen &&
    periodOpen(config, now) &&
    validLink(config.formUrl, "form") &&
    validLink(config.shopeeUrl, "shopee")
  );
}
