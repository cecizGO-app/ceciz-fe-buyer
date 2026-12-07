import { useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  AlertCircle,
  CheckCircle2,
  CircleHelp,
  Clock3,
  ExternalLink,
  History,
  Loader2,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Receipt,
  RefreshCw,
  Save,
  WalletCards,
} from "lucide-react";
import { AppShell, PageHeader, StatusBadge } from "@/components/buyer-ui";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mapSelectedGoToLineGroup, useBuyer } from "@/context/buyer-context";
import { formatDateTimeWib } from "@/lib/api";
import { useCsContactQuery, useFaqQuery } from "@/hooks/use-buyer-queries";

export function ProfilePage() {
  const navigate = useNavigate();
  const {
    profile,
    updateProfile,
    isUpdatingProfile,
    refreshProfile,
    logout,
  } = useBuyer();

  const { data: apiFaqs = [], isLoading: isFaqLoading } = useFaqQuery();
  const { data: csContact } = useCsContactQuery();

  const rawWaDigits = (csContact?.whatsapp || csContact?.phone || "").replace(/[^\d]/g, "");
  const waUrl =
    csContact?.url ||
    (rawWaDigits ? `https://wa.me/${rawWaDigits}` : undefined);

  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [lineId, setLineId] = useState<string | null>(null);
  const [selectedGo, setSelectedGo] = useState<"GO 1" | "GO 2" | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const displayName = name ?? profile.name;
  const displayPhone = phone ?? profile.phone;
  const displayLineId = lineId ?? profile.lineId;
  const displayGo = selectedGo ?? (profile.selectedGo || "GO 1");
  const displayAddress = address ?? (profile.address || "");

  const lineChangedWarning =
    profile.approvalStatus === "APPROVED" &&
    ((lineId !== null && lineId.trim() !== profile.lineId) ||
      (selectedGo !== null && selectedGo !== profile.selectedGo));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!displayName.trim()) {
      setFormError("Display name wajib diisi.");
      return;
    }

    try {
      await updateProfile({
        name: displayName.trim(),
        contact: displayPhone.trim() || null,
        idLine: displayLineId.trim() || null,
        lineGroup: mapSelectedGoToLineGroup(displayGo),
        address: displayAddress.trim() || null,
      });
      setName(null);
      setPhone(null);
      setLineId(null);
      setSelectedGo(null);
      setAddress(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan perubahan profil.");
    }
  };

  const handleRefreshApproval = async () => {
    setIsRefreshing(true);
    try {
      await refreshProfile();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const initials = (profile.name || profile.email || "B").trim().charAt(0).toUpperCase();
  const approvalBadgeLabel =
    profile.approvalStatus === "APPROVED"
      ? "Approved"
      : profile.approvalStatus === "REJECTED"
        ? "Rejected"
        : "Pending";

  return (
    <AppShell>
      <PageHeader
        title="Profile"
        description="Kelola data profil, ID LINE, dan grup LINE yang terhubung dengan sistem Admin CECIZ GO."
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_.8fr]">
        <div className="space-y-5">
          {/* Approval Verification Status Card */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary-deep">
                  {profile.approvalStatus === "APPROVED" ? (
                    <CheckCircle2 className="size-5 text-[#1E6B4A]" />
                  ) : profile.approvalStatus === "REJECTED" ? (
                    <AlertCircle className="size-5 text-[#9B2C2C]" />
                  ) : (
                    <Clock3 className="size-5 text-[#7A4F00]" />
                  )}
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-foreground">
                    Status Verifikasi Akun Buyer
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {profile.approvalStatus === "APPROVED" && profile.approvedAt
                      ? `Disetujui pada ${formatDateTimeWib(profile.approvedAt)}`
                      : profile.approvalSubmittedAt
                        ? `Diajukan pada ${formatDateTimeWib(profile.approvalSubmittedAt)}`
                        : "Lengkapi ID LINE & Group LINE untuk diverifikasi Admin"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={approvalBadgeLabel} />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isRefreshing}
                  onClick={() => void handleRefreshApproval()}
                  className="cursor-pointer font-semibold"
                >
                  <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
              </div>
            </div>

            {profile.approvalStatus === "PENDING" && (
              <p className="mt-3 rounded-lg border border-[#F6D28A] bg-[#FFF2D6] px-3.5 py-2.5 text-xs leading-relaxed text-[#7A4F00]">
                Akun kamu sedang menunggu persetujuan Admin. Kamu tetap bisa melihat invoice, tax,
                tracking, dan notifikasi, namun pembuatan pesanan baru akan aktif setelah status{" "}
                <strong>Approved</strong>.
              </p>
            )}

            {profile.approvalStatus === "REJECTED" && (
              <div className="mt-3 rounded-lg border border-[#F6B8B8] bg-[#FDE3E3] px-3.5 py-2.5 text-xs leading-relaxed text-[#9B2C2C]">
                <p className="font-bold">Pengajuan akun ditolak oleh Admin</p>
                {profile.approvalRejectReason && (
                  <p className="mt-1">Alasan: {profile.approvalRejectReason}</p>
                )}
                <p className="mt-1">
                  Silakan perbarui <strong>ID LINE</strong> atau <strong>Group LINE</strong> di
                  bawah lalu klik <strong>Save changes</strong> untuk mengajukan verifikasi ulang.
                </p>
              </div>
            )}
          </section>

          {/* Main Profile Info & Form */}
          <form
            onSubmit={handleSave}
            className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6"
          >
            <div className="flex items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-cream font-display text-xl font-bold text-foreground">
                {profile.image ? (
                  <img
                    src={profile.image}
                    alt="Buyer profile picture"
                    className="size-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  initials
                )}
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-foreground">
                  {profile.name || "Buyer CECIZ GO"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  CECIZ GO buyer · {profile.selectedGo || "Belum pilih grup"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Foto profil disinkronkan dari akun Google kamu.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="name">Display name *</Label>
                <Input
                  id="name"
                  value={displayName}
                  placeholder="Nama tampilan kamu"
                  onChange={(e) => setName(e.target.value)}
                  className="mt-2 h-11"
                />
              </div>
              <div>
                <Label htmlFor="email">Google email</Label>
                <Input
                  id="email"
                  value={profile.email}
                  readOnly
                  className="mt-2 h-11 bg-muted cursor-not-allowed"
                />
              </div>
              <div>
                <Label htmlFor="lineId">ID LINE</Label>
                <Input
                  id="lineId"
                  value={displayLineId}
                  placeholder="ID LINE aktif kamu"
                  onChange={(e) => setLineId(e.target.value)}
                  className="mt-2 h-11"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone / WhatsApp</Label>
                <Input
                  id="phone"
                  value={displayPhone}
                  placeholder="08xxxxxxxxxx"
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-2 h-11"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Group LINE</Label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {(["GO 1", "GO 2"] as const).map((g) => (
                    <button
                      type="button"
                      key={g}
                      onClick={() => setSelectedGo(g)}
                      className={`flex h-11 items-center justify-center gap-2 rounded-lg border text-sm font-bold transition-colors cursor-pointer ${
                        displayGo === g
                          ? "border-primary bg-primary-soft text-primary-deep"
                          : "bg-surface text-muted-foreground hover:border-primary/50"
                      }`}
                    >
                      {displayGo === g && <CheckCircle2 className="size-4" />}
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="address">Alamat pengiriman</Label>
                <Input
                  id="address"
                  value={displayAddress}
                  placeholder="Alamat lengkap pengiriman paket"
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-2 h-11"
                />
              </div>
            </div>

            {lineChangedWarning && (
              <p className="mt-4 rounded-lg border border-[#F6D28A] bg-[#FFF2D6] px-3 py-2 text-xs text-[#7A4F00]">
                Mengubah <strong>ID LINE</strong> atau <strong>Group LINE</strong> akan mengirim
                ulang pengajuan verifikasi ke Admin (status kembali menjadi Pending sampai disetujui).
              </p>
            )}

            {formError && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-[#F6B8B8] bg-[#FDE3E3] px-3 py-2 text-xs font-medium text-[#9B2C2C]"
              >
                {formError}
              </p>
            )}

            <Button
              type="submit"
              disabled={isUpdatingProfile}
              className="mt-5 w-full sm:w-auto font-bold cursor-pointer"
            >
              {isUpdatingProfile ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              {profile.approvalStatus === "REJECTED" ? "Simpan & Ajukan Ulang" : "Save changes"}
            </Button>
          </form>

          {/* FAQs Accordion */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex items-center gap-2">
              <CircleHelp className="size-5 text-primary-deep" />
              <h2 className="font-display text-lg font-bold text-foreground">
                Frequently asked questions
              </h2>
            </div>
            {isFaqLoading ? (
              <p className="mt-4 text-sm text-muted-foreground">Memuat daftar FAQ dari server...</p>
            ) : apiFaqs.length > 0 ? (
              <Accordion type="single" collapsible className="mt-3">
                {apiFaqs.map(([q, a], i) => (
                  <AccordionItem value={`q${i}`} key={`${q}-${i}`}>
                    <AccordionTrigger className="text-left font-semibold">{q}</AccordionTrigger>
                    <AccordionContent className="leading-relaxed text-muted-foreground">
                      {a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Belum ada FAQ yang ditambahkan oleh Admin.
              </p>
            )}
          </section>
        </div>

        {/* Aside: Support CS & Actions */}
        <aside className="space-y-5">
          <section className="rounded-xl bg-sky-soft p-5">
            <h2 className="font-display font-bold text-foreground">Contact Admin / CS</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {csContact?.csContact ||
                "Butuh bantuan terkait batch, pembayaran, atau pengiriman? Hubungi tim Admin CECIZ GO."}
            </p>
            {waUrl && (
              <Button
                asChild
                variant="outline"
                className="mt-4 w-full bg-surface font-bold hover:bg-surface/90"
              >
                <a href={waUrl} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="size-4 text-[#1E6B4A]" />
                  WhatsApp CS
                  <ExternalLink className="size-4 ml-1" />
                </a>
              </Button>
            )}
            {csContact?.email && (
              <a
                href={`mailto:${csContact.email}`}
                className="mt-3 flex items-center justify-center gap-2 text-sm font-semibold text-primary-deep hover:underline"
              >
                <Mail className="size-4" />
                {csContact.email}
              </a>
            )}
          </section>

          <section className="rounded-xl border border-border bg-card p-4 shadow-card lg:hidden">
            <p className="mb-3 flex items-center gap-2 font-display font-bold text-foreground">
              <Menu className="size-4" />
              More
            </p>
            <div className="space-y-1">
              <Link
                to="/payments"
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold hover:bg-muted"
              >
                <WalletCards className="size-4" />
                Payments
              </Link>
              <Link
                to="/history"
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold hover:bg-muted"
              >
                <History className="size-4" />
                Order History
              </Link>
              <Link
                to="/invoices"
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold hover:bg-muted"
              >
                <Receipt className="size-4" />
                Tagihan Tax
              </Link>
            </div>
          </section>

          <Button
            variant="outline"
            className="w-full font-bold cursor-pointer text-destructive hover:bg-destructive/10"
            onClick={() => void handleLogout()}
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
        </aside>
      </div>
    </AppShell>
  );
}

export default ProfilePage;
