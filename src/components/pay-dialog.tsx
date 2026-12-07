import { useState, useEffect } from "react";
import { FileText, UploadCloud, AlertCircle, RefreshCw, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/buyer-ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useUploadInvoicePaymentMutation,
  useUploadTaxPaymentMutation,
} from "@/hooks/use-buyer-queries";

function parseAmountNumber(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");
  return Number(digits) || 0;
}

function mapPaymentMethodEnum(val: string): "BCA" | "QRIS" | "SEABANK" | "SPAY" {
  const v = val.toUpperCase();
  if (v === "QRIS") return "QRIS";
  if (v === "SEABANK") return "SEABANK";
  if (v === "SHOPEEPAY" || v === "SPAY") return "SPAY";
  return "BCA";
}

export function PayDialog({
  total,
  label = "Pay Now",
  title = "Confirm payment",
  invoiceId,
  taxId,
  onClosed,
}: {
  total: string;
  label?: string;
  title?: string;
  invoiceId?: string;
  taxId?: string;
  onClosed?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [method, setMethod] = useState("bca");
  const [amountInput, setAmountInput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const uploadInvoicePayment = useUploadInvoicePaymentMutation();
  const uploadTaxPayment = useUploadTaxPaymentMutation();
  const isSubmitting = uploadInvoicePayment.isPending || uploadTaxPayment.isPending;

  const currentAmount = amountInput ?? total;

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      const wasDone = done;
      setDone(false);
      setSelectedFile(null);
      setPreviewUrl(null);
      setFileName(null);
      setAmountInput(null);
      setError(null);
      if (wasDone) {
        onClosed?.();
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validasi tipe file
    if (!["image/jpeg", "image/png", "image/jpg", "image/webp"].includes(file.type)) {
      setError("Hanya format JPG, PNG, dan WEBP yang didukung.");
      return;
    }

    // Validasi ukuran file (maksimal 5 MB)
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran file melebihi batas maksimal 5 MB.");
      return;
    }

    setError(null);
    setSelectedFile(file);
    setFileName(file.name);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (!selectedFile) return;

    const numericAmount = parseAmountNumber(currentAmount);
    const paymentMethodEnum = mapPaymentMethodEnum(method);

    try {
      if (taxId) {
        await uploadTaxPayment.mutateAsync({
          taxId,
          proof: selectedFile,
          amount: numericAmount,
          payment_method: paymentMethodEnum,
        });
      } else if (invoiceId) {
        await uploadInvoicePayment.mutateAsync({
          invoiceId,
          proof: selectedFile,
          amount: numericAmount,
          payment_method: paymentMethodEnum,
        });
      }
      setDone(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengunggah bukti pembayaran ke server. Pastikan sesi login aktif."
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="w-full sm:w-auto bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer">
          <UploadCloud className="size-4" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#E3EAF4] shadow-[0_8px_24px_rgba(41,69,106,0.14)] sm:max-w-md">
        {done ? (
          <div className="py-8 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#DDF4E8] text-[#1E6B4A] border border-[#B7E4CD]">
              <FileText className="size-6" />
            </span>
            <DialogTitle className="mt-5 text-xl font-bold text-[#1E3A66]">
              Proof submitted
            </DialogTitle>
            <DialogDescription className="mb-3 mt-2 text-sm text-[#5B6B85]">
              Your payment is waiting for admin verification.
            </DialogDescription>
            <div className="mt-2 flex justify-center">
              <StatusBadge status="Pending Verification" />
            </div>
            <Button
              className="mt-6 w-full bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer"
              onClick={() => handleOpenChange(false)}
            >
              Close
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-[#1E3A66]">{title}</DialogTitle>
              <DialogDescription className="text-sm text-[#5B6B85]">
                Submit your transfer proof for verification.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label className="text-xs font-semibold text-[#1E3A66]">Payment method</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger className="mt-2 h-11 border-[#CCDEF4] rounded-xl text-[#1E3A66]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["BCA", "QRIS", "SeaBank", "ShopeePay"].map((x) => (
                      <SelectItem value={x.toLowerCase()} key={x}>
                        {x}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="amount" className="text-xs font-semibold text-[#1E3A66]">
                  Payment amount
                </Label>
                <Input
                  id="amount"
                  className="mt-2 h-11 border-[#CCDEF4] rounded-xl text-[#1E3A66]"
                  value={currentAmount}
                  onChange={(e) => setAmountInput(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="proof" className="text-xs font-semibold text-[#1E3A66]">
                  Payment proof
                </Label>

                {previewUrl ? (
                  <div className="mt-2 rounded-xl border border-[#ADC9EE] bg-[#E2ECF9]/30 p-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={previewUrl}
                        alt="Bukti pembayaran"
                        className="size-16 rounded-lg object-cover border border-[#CCDEF4]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#1E3A66]">{fileName}</p>
                        <p className="text-[11px] text-[#1E6B4A] font-semibold mt-0.5">
                          ✓ File siap diunggah
                        </p>
                        <label
                          htmlFor="proof"
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#2F5C9E] hover:underline cursor-pointer"
                        >
                          <RefreshCw className="size-3" />
                          <span>Ganti bukti foto</span>
                        </label>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="proof"
                    className="mt-2 flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#3F6FB5] bg-[#E2ECF9]/40 px-4 text-center transition-colors hover:bg-[#E2ECF9]/70"
                  >
                    <UploadCloud className="size-6 text-[#1E3A66]" />
                    <span className="mt-2 text-sm font-semibold text-[#1E3A66]">
                      Choose a photo
                    </span>
                    <span className="text-xs text-[#5B6B85]">JPG or PNG, up to 5 MB</span>
                  </label>
                )}

                <Input
                  id="proof"
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  className="sr-only"
                  onChange={handleFileChange}
                />

                {error && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-[#9B2C2C]">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              <Button
                className="h-11 w-full bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer disabled:opacity-50"
                onClick={handleSubmit}
                disabled={!fileName || isSubmitting}
              >
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                <span>Submit for verification</span>
              </Button>
              <p className="text-center text-xs text-[#5B6B85] leading-relaxed">
                CECIZ GO will review your proof. You cannot approve your own payment.
              </p>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default PayDialog;
