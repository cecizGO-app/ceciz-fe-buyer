import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  PartyPopper,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBuyer } from "@/context/buyer-context";

export function OnboardingPage() {
  const navigate = useNavigate();
  const {
    profile,
    isLoggedIn,
    needsWelcome,
    dismissWelcome,
    refetchProfile,
    submitOnboarding,
    logout,
    showToast,
  } = useBuyer();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isResubmittingRejected, setIsResubmittingRejected] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [draft, setDraft] = useState<{
    dn?: string;
    lineId?: string;
    phone?: string;
    address?: string;
    group?: "GO 1" | "GO 2";
  }>({});

  const form = {
    dn: draft.dn ?? (profile.lineDn || profile.name || ""),
    lineId: draft.lineId ?? (profile.lineId || ""),
    phone: draft.phone ?? (profile.phone || ""),
    address: draft.address ?? (profile.address || ""),
    group: draft.group ?? (profile.selectedGo || ("GO 1" as const)),
  };

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  // Jika akun sudah approved dan tidak perlu layar sambutan lagi, langsung ke Dashboard
  if (profile.onboardingStatus === "approved" && !needsWelcome && !isSubmitting) {
    return <Navigate to="/" replace />;
  }

  const valid = Boolean(form.dn.trim() && form.lineId.trim() && form.group);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await submitOnboarding({
        lineDn: form.dn.trim(),
        lineId: form.lineId.trim(),
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
        selectedGo: form.group,
      });
      setIsResubmittingRejected(false);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengirim pengajuan akun. Silakan periksa data dan coba lagi.";
      setSubmitError(msg);
      showToast(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckApprovalStatus = async () => {
    if (isCheckingStatus) return;
    setIsCheckingStatus(true);
    try {
      await refetchProfile();
      showToast("Status persetujuan telah diperbarui.");
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const handleEnterDashboard = () => {
    dismissWelcome();
    navigate("/", { replace: true });
  };

  const showForm =
    profile.onboardingStatus === "not_submitted" ||
    (profile.onboardingStatus === "rejected" && isResubmittingRejected);

  const showPending = profile.onboardingStatus === "pending_approval";
  const showRejected = profile.onboardingStatus === "rejected" && !isResubmittingRejected;
  const showApprovedWelcome = profile.onboardingStatus === "approved" && needsWelcome;

  const displayDn = profile.lineDn || profile.name || form.dn || "Buyer";

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-5 py-10 antialiased">
      <div className="w-full max-w-md">
        <div className="flex justify-center">
          <Brand />
        </div>
        <div className="mt-8 rounded-xl border border-border bg-card p-6 shadow-card sm:p-8">
          {/* 1. FORM REGISTRASI / PERBAIKAN PENGAJUAN */}
          {showForm && (
            <form onSubmit={handleSubmit}>
              <p className="text-sm font-bold text-primary-deep">
                {profile.onboardingStatus === "rejected"
                  ? "Perbaiki Pengajuan Buyer"
                  : "Registrasi Awal Buyer"}
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold text-foreground">
                Lengkapi data akunmu
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {profile.email ? (
                  <>
                    Masuk menggunakan email Google{" "}
                    <span className="font-semibold text-foreground">{profile.email}</span>. Data di
                    bawah ini akan diverifikasi Admin sebelum akses dashboard dibuka.
                  </>
                ) : (
                  "Lengkapi identitas LINE dan kontakmu agar pesanan terhubung langsung dengan sistem Admin CECIZ GO."
                )}
              </p>

              {profile.onboardingStatus === "rejected" && profile.approvalRejectReason && (
                <div className="mt-4 rounded-xl border border-[#F6B8B8] bg-[#FDE3E3]/70 p-3.5 text-xs text-[#9B2C2C]">
                  <p className="font-bold">Alasan penolakan sebelumnya:</p>
                  <p className="mt-1 leading-relaxed">{profile.approvalRejectReason}</p>
                </div>
              )}

              {submitError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl border border-[#F6B8B8] bg-[#FDE3E3] p-3.5 text-xs font-medium text-[#9B2C2C]"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="dn">Display Name / DN LINE *</Label>
                  <Input
                    id="dn"
                    placeholder="Masukkan nama tampilan / DN LINE kamu"
                    value={form.dn}
                    onChange={(e) => setDraft((prev) => ({ ...prev, dn: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="line">ID LINE *</Label>
                  <Input
                    id="line"
                    placeholder="Masukkan ID LINE aktif kamu"
                    value={form.lineId}
                    onChange={(e) => setDraft((prev) => ({ ...prev, lineId: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Nomor WhatsApp (Opsional)</Label>
                  <Input
                    id="phone"
                    placeholder="Contoh: 0812xxxxxxxx"
                    value={form.phone}
                    onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="address">Alamat Pengiriman (Opsional)</Label>
                  <Input
                    id="address"
                    placeholder="Kota / alamat lengkap pengiriman"
                    value={form.address}
                    onChange={(e) => setDraft((prev) => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Pilih Group LINE *</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {(["GO 1", "GO 2"] as const).map((g) => (
                      <button
                        type="button"
                        key={g}
                        onClick={() => setDraft((prev) => ({ ...prev, group: g }))}
                        className={`flex h-12 items-center justify-center gap-2 rounded-lg border text-sm font-bold transition-colors cursor-pointer ${form.group === g
                          ? "border-primary bg-primary-soft text-primary-deep"
                          : "bg-surface text-muted-foreground hover:border-primary/50"
                          }`}
                      >
                        {form.group === g && <CheckCircle2 className="size-4" />}
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={!valid || isSubmitting}
                className="mt-7 h-12 w-full font-bold cursor-pointer"
              >
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                <span>
                  {profile.onboardingStatus === "rejected"
                    ? "Kirim Ulang Pengajuan"
                    : "Kirim Pengajuan Akun"}
                </span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="mt-3 w-full text-xs font-semibold text-muted-foreground hover:text-destructive cursor-pointer"
              >
                <LogOut className="size-3.5" />
                Keluar / Ganti Akun Google
              </Button>
            </form>
          )}

          {/* 2. LAYAR PENDING APPROVAL (GATEKEEPING) */}
          {showPending && (
            <div className="text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#FFF2D6] text-[#7A4F00] border border-[#F6D28A]">
                <Clock className="size-7" />
              </span>
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#7A4F00]">
                Menunggu Persetujuan Admin
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold text-foreground">
                Pengajuan akun sedang ditinjau
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Admin CECIZ GO akan memverifikasi identitas LINE kamu terlebih dahulu sebelum
                membuka akses penuh ke Buyer Dashboard.
              </p>

              <div className="mt-5 rounded-xl border border-border bg-surface p-4 text-left text-sm space-y-2.5">
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">DN LINE</span>
                  <strong className="text-right text-foreground">{displayDn}</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">ID LINE</span>
                  <strong className="text-right text-foreground">
                    {profile.lineId || form.lineId || "-"}
                  </strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">Group LINE</span>
                  <strong className="text-right text-primary-deep">{profile.selectedGo}</strong>
                </div>
                {profile.email && (
                  <div className="flex justify-between gap-3 border-t border-border pt-2">
                    <span className="text-muted-foreground">Email Google</span>
                    <span className="truncate text-right text-xs font-medium text-foreground">
                      {profile.email}
                    </span>
                  </div>
                )}
              </div>

              <Button
                type="button"
                size="lg"
                disabled={isCheckingStatus}
                onClick={handleCheckApprovalStatus}
                className="mt-6 h-12 w-full font-bold cursor-pointer"
              >
                {isCheckingStatus ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <RefreshCw className="size-4" />
                )}
                <span>Cek Status Persetujuan</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="mt-3 w-full font-semibold text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <LogOut className="size-4" />
                Keluar / Ganti Akun
              </Button>
            </div>
          )}

          {/* 3. LAYAR REJECTED */}
          {showRejected && (
            <div className="text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#FDE3E3] text-[#9B2C2C] border border-[#F6B8B8]">
                <XCircle className="size-7" />
              </span>
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#9B2C2C]">
                Pengajuan Ditolak
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold text-foreground">
                Data akun perlu diperbaiki
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Admin belum dapat menyetujui pengajuan akunmu saat ini. Silakan periksa alasan di
                bawah dan kirim ulang data yang sesuai.
              </p>

              <div className="mt-5 rounded-xl border border-[#F6B8B8] bg-[#FDE3E3]/60 p-4 text-left text-sm text-[#9B2C2C]">
                <p className="text-xs font-bold uppercase tracking-wide">Catatan dari Admin</p>
                <p className="mt-1.5 font-medium leading-relaxed">
                  {profile.approvalRejectReason ||
                    "Identitas DN LINE / ID LINE belum sesuai dengan anggota grup CECIZ GO. Mohon periksa kembali."}
                </p>
              </div>

              <Button
                type="button"
                size="lg"
                onClick={() => {
                  setSubmitError(null);
                  setIsResubmittingRejected(true);
                }}
                className="mt-6 h-12 w-full font-bold cursor-pointer"
              >
                <RotateCcw className="size-4" />
                <span>Perbaiki & Kirim Ulang</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="mt-3 w-full font-semibold text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <LogOut className="size-4" />
                Keluar / Ganti Akun
              </Button>
            </div>
          )}

          {/* 4. LAYAR SAMBUTAN APPROVED */}
          {showApprovedWelcome && (
            <div className="text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#DDF4E8] text-[#1E6B4A] border border-[#B7E4CD]">
                <PartyPopper className="size-7" />
              </span>
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#1E6B4A]">
                Akun Disetujui
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold text-foreground">
                Selamat datang, {displayDn}! 🎉
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Resmi bergabung di{" "}
                <span className="font-bold text-primary-deep">{profile.selectedGo}</span>. Kamu
                sekarang memiliki akses penuh ke Buyer Dashboard untuk memantau pesanan, tagihan,
                dan pengirimanmu.
              </p>
              <Button
                type="button"
                size="lg"
                onClick={handleEnterDashboard}
                className="mt-7 h-12 w-full font-bold cursor-pointer"
              >
                Masuk ke Dashboard
              </Button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default OnboardingPage;
