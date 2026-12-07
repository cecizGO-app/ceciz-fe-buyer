import { useState } from "react";
import { ExternalLink, ClipboardList, ShoppingBag, LockKeyhole, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { StoryCarousel } from "@/components/story-carousel";
import {
  useBuyerOrdersQuery,
  useBuyerTrackingQuery,
  useCsContactQuery,
} from "@/hooks/use-buyer-queries";
import { formatDateShort } from "@/lib/api";
import { canCheckout, periodOpen, validLink, type CheckoutConfig } from "@/lib/checkout";

export function Announcements() {
  const { data: myOrders = [] } = useBuyerOrdersQuery();
  const { data: trackings = [] } = useBuyerTrackingQuery();
  const { data: csContact } = useCsContactQuery();

  const liveLinks = trackings.find((t) => t.checkoutLinks)?.checkoutLinks ?? null;

  const config: CheckoutConfig = {
    formUrl: liveLinks?.googleFormUrl || "",
    shopeeUrl: liveLinks?.shopeeCheckoutUrl || "",
    formOpen: liveLinks ? liveLinks.googleFormOpen : false,
    shopeeOpen: liveLinks ? liveLinks.shopeeOpen : false,
    starts: liveLinks?.checkoutStartDate ? liveLinks.checkoutStartDate.slice(0, 10) : "2020-01-01",
    ends: liveLinks?.checkoutEndDate ? liveLinks.checkoutEndDate.slice(0, 10) : "2099-12-31",
  };

  const [openedForm, setOpenedForm] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const now = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const active = periodOpen(config, now);
  const formAvailable = active && config.formOpen && validLink(config.formUrl, "form");
  const checkoutAvailable = canCheckout(config, confirmed, now);

  const myActiveOrders = myOrders.filter(
    (o) => o.status !== "Completed" && o.status !== "Cancelled"
  );
  const myActiveBatchCodes = Array.from(new Set(myActiveOrders.map((o) => o.batch)));

  const activeBatchSummary =
    myActiveBatchCodes.length > 0
      ? `Kamu memiliki ${myActiveBatchCodes.length} batch aktif (${myActiveBatchCodes
          .slice(0, 3)
          .join(", ")})`
      : "Pesanan yang direkap Admin dari grup LINE akan tampil otomatis di akunmu";

  const scheduleLabel =
    liveLinks?.checkoutStartDate && liveLinks?.checkoutEndDate
      ? `Periode CO: ${formatDateShort(liveLinks.checkoutStartDate)} – ${formatDateShort(liveLinks.checkoutEndDate)} WIB`
      : "Status link dikelola oleh Admin CECIZ GO (WIB)";

  return (
    <section className="mt-7" aria-label="Pengumuman buyer">
      <div className="mb-4">
        <h2 className="font-display text-lg font-bold">CECIZ updates</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Pengumuman, ringkasan batch kamu & panduan checkout
        </p>
      </div>
      <StoryCarousel
        label="Pengumuman CECIZ"
        className="mb-4 rounded-xl bg-primary-soft"
        slides={[
          <div className="flex min-h-56 h-56 items-center gap-5 px-5 pb-14 pt-4 sm:px-7" key="slide-1">
            <ClipboardList className="hidden size-16 shrink-0 text-primary-deep sm:block" />
            <div>
              <p className="text-xs font-bold uppercase text-primary-deep">Before you checkout</p>
              <h3 className="mt-2 font-display text-xl font-bold">Isi detail barang dulu, baru CO ♡</h3>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                Saat paketmu sudah berstatus Bisa di-CO, pastikan kamu mengisi Google Form detail
                barang terlebih dahulu sebelum checkout melalui link Shopee resmi.
              </p>
            </div>
          </div>,
          <div className="flex min-h-56 h-56 items-center bg-cream px-5 pb-14 pt-4 sm:px-7" key="slide-2">
            <div>
              <p className="text-xs font-bold uppercase text-cream-foreground">Your Batch Status</p>
              <h3 className="mt-2 font-display text-xl font-bold">{activeBatchSummary}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {csContact?.displayText ||
                  "Jadwal pembukaan form & link CO mengikuti pengumuman resmi Admin."}
              </p>
            </div>
          </div>,
          <div className="flex min-h-56 h-56 items-center bg-sky-soft px-5 pb-14 pt-4 sm:px-7" key="slide-3">
            <div>
              <p className="text-xs font-bold uppercase text-primary-deep">Community · CECIZ GO</p>
              <Quote className="mt-2 size-7 text-primary-deep" />
              <h3 className="mt-2 font-display text-xl font-bold">
                “Packing super aman, update batch dan tagihan tax transparan dari awal sampai tiba.”
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Terima kasih sudah mempercayakan koleksi merchandise kesayanganmu bersama CECIZ GO ♡
              </p>
            </div>
          </div>,
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <article className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-primary-soft text-primary-deep">
              <ClipboardList className="size-5" />
            </span>
            <span className="text-xs font-semibold text-primary-deep">01 · Wajib sebelum CO</span>
          </div>
          <h3 className="mt-4 font-display text-lg font-bold">Form detail checkout</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Catat barang yang akan kamu CO supaya admin bisa mencocokkan pesananmu.
          </p>
          <p className="my-3 text-xs font-semibold text-muted-foreground">
            {!active || !config.formOpen
              ? "Periode ditutup"
              : !config.formUrl
                ? "Menunggu link form periode aktif dari admin"
                : "Form dibuka"}
          </p>
          {formAvailable ? (
            <Button asChild className="w-full" onClick={() => setOpenedForm(true)}>
              <a href={config.formUrl} target="_blank" rel="noopener noreferrer">
                Isi Google Form
                <ExternalLink className="size-4" />
              </a>
            </Button>
          ) : (
            <Button disabled variant="outline" className="w-full">
              <LockKeyhole className="size-4" />
              Menunggu link form dari admin
            </Button>
          )}
          <div className="mt-4 flex items-start gap-2">
            <Checkbox
              id="form-confirmed"
              disabled={!openedForm || !formAvailable}
              checked={confirmed}
              onCheckedChange={(v: boolean | "indeterminate") => setConfirmed(v === true)}
            />
            <Label htmlFor="form-confirmed" className="text-xs font-medium leading-relaxed">
              Saya sudah mengirim form detail barang untuk periode ini.
            </Label>
          </div>
        </article>

        <article className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-cream text-cream-foreground">
              <ShoppingBag className="size-5" />
            </span>
            <span className="text-xs font-semibold text-cream-foreground">02 · Checkout</span>
          </div>
          <h3 className="mt-4 font-display text-lg font-bold">CO lewat Shopee</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Lanjutkan checkout pelunasan pengiriman lokal melalui link Shopee resmi dari admin.
          </p>
          <p className="my-3 text-xs font-semibold text-muted-foreground">
            {!active || !config.shopeeOpen
              ? "Periode ditutup"
              : !config.shopeeUrl
                ? "Menunggu link dari admin"
                : !confirmed
                  ? "Dibuka setelah form detail dikonfirmasi"
                  : "Siap checkout"}
          </p>
          {checkoutAvailable ? (
            <Button asChild className="w-full">
              <a href={config.shopeeUrl} target="_blank" rel="noopener noreferrer">
                Checkout Shopee
                <ExternalLink className="size-4" />
              </a>
            </Button>
          ) : (
            <Button disabled variant="outline" className="w-full">
              <LockKeyhole className="size-4" />
              Checkout belum dibuka
            </Button>
          )}
          <p className="mt-4 text-xs text-muted-foreground">{scheduleLabel}</p>
        </article>
      </div>
    </section>
  );
}

export default Announcements;
