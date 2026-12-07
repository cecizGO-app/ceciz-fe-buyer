import { useState } from "react";
import {
  Check,
  ChevronRight,
  Disc3,
  LockKeyhole,
  MapPin,
  Package,
  StickyNote,
  WalletCards,
} from "lucide-react";
import { AppShell, EmptyState, PageHeader, StatusBadge } from "@/components/buyer-ui";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBuyerPoAlbumsQuery, type NormalizedPoAlbum } from "@/hooks/use-buyer-queries";
import { trackingStages } from "@/lib/mock-data";

function PoAlbumDetailBody({ album }: { album: NormalizedPoAlbum }) {
  const safeCurrent = Math.min(Math.max(album.stageIndex, 0), trackingStages.length - 1);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold uppercase text-primary-deep">
              {album.batchCode}
            </span>
            <Badge className="border-0 bg-primary-soft text-primary-deep text-[10px] font-bold shadow-none">
              {album.orderType}
            </Badge>
          </div>
          <h2 className="mt-1.5 font-display text-lg sm:text-xl font-bold text-foreground">
            {album.albumName}
          </h2>
          {album.memberName && (
            <p className="mt-0.5 text-xs font-semibold text-muted-foreground">
              Fix Member: {album.memberName}
            </p>
          )}
        </div>
        <StatusBadge status={album.trackingStatus} />
      </div>

      {/* Ringkasan Harga & Qty */}
      <dl className="grid grid-cols-3 gap-2.5 rounded-xl border border-border bg-muted/40 p-3.5 text-xs">
        <div>
          <dt className="text-muted-foreground">Jumlah</dt>
          <dd className="mt-0.5 font-bold text-foreground">{album.qty} pcs</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Harga Satuan</dt>
          <dd className="mt-0.5 font-bold text-foreground">{album.unitPrice}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Total Harga</dt>
          <dd className="mt-0.5 font-bold text-primary-deep">{album.totalPrice}</dd>
        </div>
      </dl>

      {/* Skema DP & FP */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <WalletCards className="size-3.5 text-primary-deep" />
              Down Payment (DP)
            </span>
            <StatusBadge status={album.dpPaid ? "Paid" : "Unpaid"} />
          </div>
          <p className="mt-2 font-display text-lg font-extrabold text-foreground">
            {album.dpAmount}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Metode: {album.dpMethod}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <WalletCards className="size-3.5 text-[#7A4F00]" />
              Final Payment (FP)
            </span>
            <StatusBadge status={album.fpPaid ? "Paid" : "Unpaid"} />
          </div>
          <p className="mt-2 font-display text-lg font-extrabold text-foreground">
            {album.fpAmount}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Metode: {album.fpMethod}</p>
        </div>
      </div>

      {/* 7 Tahap Tracking */}
      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-display text-sm font-bold text-foreground">
          Progress Pengiriman (7 Tahap)
        </h3>
        <div className="mt-4 overflow-x-auto pb-1">
          <div className="grid min-w-[440px] grid-cols-7">
            {trackingStages.map((s, i) => (
              <div key={s} className="relative flex min-w-0 flex-col items-center text-center">
                <div
                  className={`absolute left-0 right-0 top-3 h-0.5 ${
                    i <= safeCurrent ? "bg-primary" : "bg-border"
                  } ${i === 0 ? "left-1/2" : ""} ${i === trackingStages.length - 1 ? "right-1/2" : ""}`}
                />
                <span
                  className={`relative z-10 grid size-6 place-items-center rounded-full transition-colors ${
                    i <= safeCurrent
                      ? "bg-primary text-primary-foreground"
                      : "border-2 border-border bg-surface text-muted-foreground"
                  }`}
                >
                  {i < safeCurrent ? (
                    <Check className="size-3" />
                  ) : i === safeCurrent ? (
                    <MapPin className="size-3" />
                  ) : (
                    <Package className="size-3" />
                  )}
                </span>
                <span
                  className={`mt-2 text-[9px] leading-tight break-words px-0.5 ${
                    i === safeCurrent ? "font-bold text-primary-deep" : "text-muted-foreground"
                  }`}
                >
                  {s}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {album.notes && (
        <div className="rounded-xl border border-[#CCDEF4] bg-[#F7FAFE] p-3.5 text-xs">
          <p className="flex items-center gap-1.5 font-bold text-[#1E3A66]">
            <StickyNote className="size-3.5 text-[#3F6FB5]" />
            Catatan Admin
          </p>
          <p className="mt-1 leading-relaxed text-[#5B6B85]">{album.notes}</p>
        </div>
      )}

      <p className="text-[11px] text-muted-foreground">
        Tampilan ini bersifat read-only. Input dan pembaruan status DP/FP serta tracking dilakukan
        langsung oleh Admin CECIZ GO.
      </p>
    </div>
  );
}

export function PoAlbumPage() {
  const { data, isLoading } = useBuyerPoAlbumsQuery();
  const albums = data?.items ?? [];

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const selected = albums.find((a) => a.id === selectedId) ?? albums[0];

  if (isLoading) {
    return (
      <AppShell>
        <PageHeader
          title="PO Album / CO Web"
          description="Pantau status pembayaran DP, pelunasan FP, dan tracking pesanan album fisik milikmu."
        />
        <div className="h-52 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-6" />
      </AppShell>
    );
  }

  if (!selected) {
    return (
      <AppShell>
        <PageHeader
          title="PO Album / CO Web"
          description="Pantau status pembayaran DP, pelunasan FP, dan tracking pesanan album fisik milikmu (read-only)."
          action={
            <span
              className="grid size-10 place-items-center rounded-xl bg-muted text-muted-foreground"
              title="Read-only PO Album"
            >
              <LockKeyhole className="size-4" />
            </span>
          }
        />
        <EmptyState
          title="Belum ada pesanan PO Album"
          description={
            data?.endpointUnavailable
              ? "Pesanan PO Album / CO Web yang diinput Admin akan tampil otomatis di sini begitu sinkronisasi data PO Album di server aktif."
              : "Pesanan PO Album / CO Web (skema DP & FP) yang diinput oleh Admin untuk akunmu akan tampil di sini."
          }
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        title="PO Album / CO Web"
        description="Pantau status pembayaran DP, pelunasan FP, dan progres tracking 7 tahap album milikmu."
        action={
          <span
            className="grid size-10 place-items-center rounded-xl bg-muted text-muted-foreground"
            title="Read-only PO Album"
          >
            <LockKeyhole className="size-4" />
          </span>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
        <div className="space-y-3">
          {albums.map((album) => (
            <button
              key={album.id}
              onClick={() => {
                setSelectedId(album.id);
                setMobileDetailOpen(true);
              }}
              className={`w-full rounded-xl border bg-card p-4 text-left shadow-card transition cursor-pointer ${
                selected.id === album.id
                  ? "border-primary ring-2 ring-primary/10"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-deep">
                    <Disc3 className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-primary-deep">
                      {album.batchCode} · {album.orderType}
                    </p>
                    <p className="mt-0.5 line-clamp-1 font-display font-bold text-foreground">
                      {album.albumName}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {album.qty} pcs · {album.totalPrice}
                    </p>
                  </div>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={album.dpPaid ? "Paid" : "Unpaid"} />
                <span className="text-[10px] font-semibold text-muted-foreground">DP</span>
                <span className="text-muted-foreground/50">·</span>
                <StatusBadge status={album.fpPaid ? "Paid" : "Unpaid"} />
                <span className="text-[10px] font-semibold text-muted-foreground">FP</span>
                <span className="ml-auto">
                  <StatusBadge status={album.trackingStatus} />
                </span>
              </div>
            </button>
          ))}
        </div>

        <section className="hidden lg:block rounded-xl border border-border bg-card p-6 shadow-card">
          <PoAlbumDetailBody album={selected} />
        </section>
      </div>

      <Dialog open={mobileDetailOpen} onOpenChange={setMobileDetailOpen}>
        <DialogContent className="max-w-md rounded-2xl p-5 sm:p-6 border border-[#CCDEF4] shadow-[0_12px_40px_rgba(41,69,106,0.18)] max-h-[90vh] overflow-y-auto">
          <DialogHeader className="sr-only">
            <DialogTitle>{selected.albumName}</DialogTitle>
            <DialogDescription>Detail PO Album {selected.batchCode}</DialogDescription>
          </DialogHeader>
          <PoAlbumDetailBody album={selected} />
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

export default PoAlbumPage;
