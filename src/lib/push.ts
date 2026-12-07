/**
 * Helper Web Push & PWA Service Worker untuk CECIZ GO Buyer Portal.
 */

export function isWebPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerBuyerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch {
    return null;
  }
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  try {
    const registration =
      (await navigator.serviceWorker.getRegistration("/")) ||
      (await registerBuyerServiceWorker());
    if (!registration) return null;
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export interface BrowserPushCredentials {
  endpoint: string;
  p256dh: string;
  auth: string;
  user_agent: string;
}

export async function subscribeToBrowserPush(
  vapidPublicKey: string
): Promise<BrowserPushCredentials> {
  if (!isWebPushSupported()) {
    throw new Error("Browser ini belum mendukung Web Push Notification.");
  }
  if (!vapidPublicKey.trim()) {
    throw new Error("Kunci VAPID Web Push belum dikonfigurasi di server.");
  }

  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error(
      "Izin notifikasi ditolak di browser. Aktifkan izin notifikasi di pengaturan browser terlebih dahulu."
    );
  }

  const registration =
    (await registerBuyerServiceWorker()) || (await navigator.serviceWorker.ready);

  if (!registration) {
    throw new Error("Service Worker gagal didaftarkan pada browser ini.");
  }

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey.trim()),
    });
  }

  const json = subscription.toJSON();
  const p256dh = json.keys?.p256dh || "";
  const auth = json.keys?.auth || "";

  if (!subscription.endpoint || !p256dh || !auth) {
    throw new Error("Gagal membaca kredensial enkripsi Web Push dari browser.");
  }

  return {
    endpoint: subscription.endpoint,
    p256dh,
    auth,
    user_agent: navigator.userAgent,
  };
}

export async function unsubscribeFromBrowserPush(): Promise<string | null> {
  const existing = await getActivePushSubscription();
  if (!existing) return null;
  const endpoint = existing.endpoint;
  await existing.unsubscribe();
  return endpoint;
}
