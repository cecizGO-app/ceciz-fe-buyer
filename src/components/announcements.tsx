import { useState } from "react";
import { ExternalLink, ClipboardList, ShoppingBag, LockKeyhole, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { StoryCarousel } from "@/components/story-carousel";
import {
  useBuyerBatchesQuery,
  useBuyerTrackingQuery,
  useCsContactQuery,
} from "@/hooks/use-buyer-queries";
import { getTodayWibDateString } from "@/lib/api";
import {
  canCheckoutWithLinks,
  isCheckoutPeriodOpen,
  isSafeHttpsUrl,
} from "@/lib/checkout";

export function Announcements() {
  const { data: openBatches = [] } = useBuyerBatchesQuery();
  const { data: trackings = [] } = useBuyerTrackingQuery();
  const { data: csContact } = useCsContactQuery();

  const [openedForm, setOpenedForm] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const nowDateStr = getTodayWibDateString();

  // Checkout links are provided by backend when any shipment reaches BISA_DI_CO
  const checkoutLinks = trackings.find((t) => t.checkoutLinks)?.checkoutLinks ?? null;

  const periodActive = isCheckoutPeriodOpen(checkoutLinks, nowDateStr);
  const formAvailable = Boolean(
    checkoutLinks &&
      periodActive &&
      checkoutLinks.google_form_open &&
      isSafeHttpsUrl(checkoutLinks.google_form_url)
  );
  const checkoutAvailable = canCheckoutWithLinks(checkoutLinks, confirmed, nowDateStr);

  const activeBatchSummary =
    openBatches.length > 0
      ? `${openBatches.length} batch PO aktif tersedia (${openBatches
          .slice(0, 3)
          .map((b) => b.code)
          .join(", ")})`
      : "Pantau pembukaan batch PO terbaru dari Admin CECIZ GO";

  return (
    <section className="mt-7" aria-label="Pengumuman buyer">
      <div className="mb-4">
        <h2 className="font-display text-lg font-bold">CECIZ updates</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Pengumuman, status batch aktif & panduan checkout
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
                Pastikan kamu mengikuti batch yang dibuka Admin agar pesanan, invoice, dan resi
                otomatis tercatat di akunmu.
              </p>
            </div>
          </div>,
          <div className="flex min-h-56 h-56 items-center bg-cream px-5 pb-14 pt-4 sm:px-7" key="slide-2">
            <div>
              <p className="text-xs font-bold uppercase text-cream-foreground">Live Batch Status</p>
              <h3 className="mt-2 font-display text-xl font-bold">{activeBatchSummary}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {csContact?.csContact || "Jadwal pembukaan form & link CO mengikuti pengumuman resmi Admin."}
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
            {!checkoutLinks
              ? "Tersedia saat ada paket berstatus Bisa di CO"
              : !periodActive || !checkoutLinks.google_form_open
                ? "Periode form ditutup oleh Admin"
                : !isSafeHttpsUrl(checkoutLinks.google_form_url)
                  ? "Menunggu link form valid dari Admin"
                  : "Form dibuka"}
          </p>
          {formAvailable && checkoutLinks?.google_form_url ? (
            <Button asChild className="w-full" onClick={() => setOpenedForm(true)}>
              <a
                href={checkoutLinks.google_form_url}
                target="_blank"
                rel="noopener noreferrer"
              >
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
            {!checkoutLinks
              ? "Tersedia saat ada paket berstatus Bisa di CO"
              : !periodActive || !checkoutLinks.shopee_open
                ? "Periode checkout ditutup oleh Admin"
                : !isSafeHttpsUrl(checkoutLinks.shopee_checkout_url)
                  ? "Menunggu link Shopee valid dari Admin"
                  : !confirmed
                    ? "Dibuka setelah form detail dikonfirmasi"
                    : "Siap checkout"}
          </p>
          {checkoutAvailable && checkoutLinks?.shopee_checkout_url ? (
            <Button asChild className="w-full">
              <a
                href={checkoutLinks.shopee_checkout_url}
                target="_blank"
                rel="noopener noreferrer"
              >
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
          <p className="mt-4 text-xs text-muted-foreground">
            Status link dikelola oleh Admin CECIZ GO (WIB)
          </p>
        </article>
      </div>
    </section>
  );
}

export default Announcements;
