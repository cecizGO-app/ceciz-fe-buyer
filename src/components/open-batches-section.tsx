import { useState } from "react";
import { Boxes, CalendarDays, Loader2, PlusCircle, ShoppingBag } from "lucide-react";
import { StatusBadge } from "@/components/buyer-ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBuyer } from "@/context/buyer-context";
import {
  useBuyerBatchesQuery,
  useCreateBuyerOrderMutation,
  type NormalizedBatch,
} from "@/hooks/use-buyer-queries";

export function OpenBatchesSection({ compact = false }: { compact?: boolean }) {
  const { profile, showToast } = useBuyer();
  const { data: batches = [], isLoading } = useBuyerBatchesQuery();
  const createOrderMutation = useCreateBuyerOrderMutation();

  const [selectedBatch, setSelectedBatch] = useState<NormalizedBatch | null>(null);
  const [itemQty, setItemQty] = useState<number>(1);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isApproved = !profile.approvalStatus || profile.approvalStatus === "APPROVED";
  const openBatches = batches.filter(
    (b) => !b.status || b.status === "OPEN" || b.status === "ACTIVE"
  );
  const displayBatches = compact ? openBatches.slice(0, 3) : openBatches;

  const handleOpenDialog = (batch: NormalizedBatch) => {
    setSelectedBatch(batch);
    setItemQty(1);
    setSubmitError(null);
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatch || itemQty < 1) return;
    setSubmitError(null);

    try {
      await createOrderMutation.mutateAsync({
        batch_id: selectedBatch.id,
        item_qty: itemQty,
      });
      setSelectedBatch(null);
      showToast(
        `Pesanan untuk ${selectedBatch.code} (${itemQty} item) berhasil dibuat! Cek menu My Orders & Payments.`
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Gagal membuat pesanan. Pastikan sesi Google kamu aktif."
      );
    }
  };

  return (
    <section className="mt-8" aria-label="Open Group Order Batches">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1E3A66]">
            Open Group Order Batches
          </h2>
          <p className="mt-1 text-sm font-medium text-[#5B6B85]">
            Daftar batch pre-order yang sedang dibuka langsung oleh Admin CECIZ GO
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-xl border border-[#E3EAF4] bg-white/70 p-5"
            />
          ))}
        </div>
      ) : displayBatches.length > 0 ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {displayBatches.map((batch) => (
            <article
              key={batch.id}
              className="flex flex-col justify-between rounded-xl border border-[#E3EAF4] bg-[#FFFFFF] p-4 shadow-[0_2px_8px_rgba(41,69,106,0.08)] transition hover:-translate-y-0.5 hover:border-[#3F6FB5]/40 hover:shadow-[0_10px_35px_rgba(63,111,181,0.13)] sm:p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{batch.flag}</span>
                    <span className="font-display text-base font-bold text-[#1E3A66]">
                      {batch.code}
                    </span>
                  </div>
                  <StatusBadge status="Open" />
                </div>
                <h3 className="mt-2.5 line-clamp-1 font-display text-base font-bold text-[#1E3A66]">
                  {batch.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5B6B85]">
                  {batch.description}
                </p>
              </div>

              <div className="mt-4 space-y-3 border-t border-[#E3EAF4] pt-3">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-[#5B6B85]">Negara & Jadwal</p>
                    <p className="mt-0.5 flex items-center gap-1 font-semibold text-[#1E3A66]">
                      <CalendarDays className="size-3.5 text-[#3F6FB5]" />
                      {batch.batchDate !== "-" ? batch.batchDate : batch.country}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5B6B85]">Status Harga</p>
                    <p className="mt-0.5 font-bold text-[#1E3A66]">
                      {batch.priceStatus === "PENDING"
                        ? batch.priceLabel || "Harga belum tersedia"
                        : "Tersedia"}
                    </p>
                  </div>
                </div>

                <Button
                  size="sm"
                  disabled={!batch.canOrder || !isApproved}
                  onClick={() => handleOpenDialog(batch)}
                  className="w-full bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  <PlusCircle className="size-4" />
                  <span>
                    {!isApproved
                      ? profile.approvalStatus === "REJECTED"
                        ? "Akun Ditolak (Cek Profil)"
                        : "Menunggu Persetujuan Admin"
                      : "Ikut PO Batch Ini"}
                  </span>
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[#CCDEF4] bg-[#FFFFFF]/70 px-6 py-8 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-full bg-[#E2ECF9] text-[#1E3A66]">
            <Boxes className="size-5" />
          </span>
          <p className="mt-3 text-sm font-bold text-[#1E3A66]">
            Belum ada batch PO yang sedang dibuka
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-[#5B6B85]">
            Saat Admin membuka batch group order baru di dashboard Admin, daftar batch tersebut akan
            otomatis tampil secara real-time di sini.
          </p>
        </div>
      )}

      <Dialog
        open={Boolean(selectedBatch)}
        onOpenChange={(open) => {
          if (!open) setSelectedBatch(null);
        }}
      >
        {selectedBatch && (
          <DialogContent className="max-w-md rounded-2xl border border-[#CCDEF4] bg-white p-6 shadow-[0_12px_40px_rgba(41,69,106,0.18)]">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-xl bg-[#E2ECF9] text-[#1E3A66]">
                  <ShoppingBag className="size-4.5" />
                </span>
                <div>
                  <DialogTitle className="text-lg font-bold text-[#1E3A66]">
                    Pesan di Batch {selectedBatch.code}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-[#5B6B85]">
                    {selectedBatch.flag} {selectedBatch.country} · {selectedBatch.title}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleConfirmOrder} className="mt-3 space-y-4">
              <div className="rounded-xl border border-[#E3EAF4] bg-[#F7FAFE] p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#5B6B85]">Batch</span>
                  <strong className="text-[#1E3A66]">{selectedBatch.code}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5B6B85]">Jadwal Batch</span>
                  <strong className="text-[#1E3A66]">{selectedBatch.batchDate}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5B6B85]">Status Harga</span>
                  <strong className="text-[#1E3A66]">
                    {selectedBatch.priceStatus === "PENDING"
                      ? selectedBatch.priceLabel || "Harga belum tersedia"
                      : "Tersedia"}
                  </strong>
                </div>
              </div>

              <div>
                <Label htmlFor="item-qty" className="text-xs font-bold text-[#1E3A66]">
                  Jumlah Item (Qty)
                </Label>
                <Input
                  id="item-qty"
                  type="number"
                  min={1}
                  max={99}
                  value={itemQty}
                  onChange={(e) => setItemQty(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1.5 h-11 border-[#CCDEF4] rounded-xl text-[#1E3A66]"
                />
                <p className="mt-1.5 text-[11px] text-[#5B6B85]">
                  Setelah pesanan dibuat, invoice tagihan otomatis masuk ke menu Payments dan
                  tercatat di sistem Admin.
                </p>
              </div>

              {submitError && (
                <p className="rounded-lg border border-[#F6B8B8] bg-[#FDE3E3] px-3 py-2 text-xs font-medium text-[#9B2C2C]">
                  {submitError}
                </p>
              )}

              <div className="flex gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedBatch(null)}
                  className="flex-1 font-bold cursor-pointer"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={createOrderMutation.isPending || itemQty < 1}
                  className="flex-1 bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer"
                >
                  {createOrderMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                  <span>Konfirmasi Pesanan</span>
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}

export default OpenBatchesSection;

