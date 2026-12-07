import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  BellOff,
  BellRing,
  CheckCircle2,
  CircleHelp,
  Disc3,
  ExternalLink,
  History,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Receipt,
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
import { useBuyer } from "@/context/buyer-context";
import {
  useCsContactQuery,
  useFaqQuery,
  useSubscribePushMutation,
  useUnsubscribePushMutation,
  useVapidPublicKeyQuery,
} from "@/hooks/use-buyer-queries";
import {
  getActivePushSubscription,
  isWebPushSupported,
  subscribeToBrowserPush,
  unsubscribeFromBrowserPush,
} from "@/lib/push";

export function ProfilePage() {
  const navigate = useNavigate();
  const { profile, updateProfile, logout, showToast } = useBuyer();

  const { data: apiFaqs = [], isLoading: isFaqLoading } = useFaqQuery();
  const { data: csContact } = useCsContactQuery();
  const { data: vapidPublicKey = "", isLoading: isVapidLoading } = useVapidPublicKeyQuery();
  const subscribePushMutation = useSubscribePushMutation();
  const unsubscribePushMutation = useUnsubscribePushMutation();

  const contactUrl = csContact?.url;
  const contactDescription =
    csContact?.displayText ||
    "Butuh bantuan terkait batch, pembayaran, atau pengiriman? Hubungi tim Admin CECIZ GO.";

  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [lineId, setLineId] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [selectedGo, setSelectedGo] = useState<"GO 1" | "GO 2" | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const pushSupported = isWebPushSupported();
  const [isPushActive, setIsPushActive] = useState(false);
  const [isPushChecking, setIsPushChecking] = useState(pushSupported);
  const [isPushWorking, setIsPushWorking] = useState(false);

  useEffect(() => {
    if (!pushSupported) return;
    let active = true;
    void getActivePushSubscription()
      .then((sub) => {
        if (active) setIsPushActive(Boolean(sub));
      })
      .finally(() => {
        if (active) setIsPushChecking(false);
      });
    return () => {
      active = false;
    };
  }, [pushSupported]);

  const isLineIdentityLocked = profile.approvalStatus === "APPROVED";

  const displayName = name ?? profile.name;
  const displayPhone = phone ?? profile.phone;
  const displayLineId = isLineIdentityLocked ? profile.lineId : (lineId ?? profile.lineId);
  const displayAddress = address ?? (profile.address || "");
  const displayGo = isLineIdentityLocked ? profile.selectedGo : (selectedGo ?? profile.selectedGo);
  const avatarSrc = profile.image || "";

  const handleTogglePush = async () => {
    if (isPushWorking) return;
    setIsPushWorking(true);
    try {
      if (isPushActive) {
        const endpoint = await unsubscribeFromBrowserPush();
        if (endpoint) {
          try {
            await unsubscribePushMutation.mutateAsync(endpoint);
          } catch {
            // Abaikan 404 jika endpoint sudah dihapus di server
          }
        }
        setIsPushActive(false);
        showToast("Notifikasi Web Push dinonaktifkan pada perangkat ini.");
      } else {
        const creds = await subscribeToBrowserPush(vapidPublicKey);
        await subscribePushMutation.mutateAsync(creds);
        setIsPushActive(true);
        showToast("Notifikasi Web Push berhasil diaktifkan!");
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memperbarui pengaturan Web Push."
      );
    } finally {
      setIsPushWorking(false);
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await updateProfile({
        name: displayName.trim(),
        lineDn: displayName.trim(),
        phone: displayPhone.trim(),
        address: displayAddress.trim(),
        ...(isLineIdentityLocked
          ? {}
          : {
              lineId: displayLineId.trim(),
              selectedGo: displayGo,
            }),
      });
      setName(null);
      setPhone(null);
      setLineId(null);
      setAddress(null);
      setSelectedGo(null);
    } catch {
      // Error toast ditampilkan oleh BuyerContext
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const initials = (profile.name || profile.email || "B").trim().charAt(0).toUpperCase();

  return (
    <AppShell>
      <PageHeader
        title="Profile"
        description="Kelola data profil, ID LINE, dan kontak yang terhubung dengan sistem Admin CECIZ GO."
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_.8fr]">
        <div className="space-y-5">
          {/* Main Profile Info & Form */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-cream font-display text-xl font-bold text-foreground">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt="Buyer profile picture"
                    className="size-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  initials
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-foreground">
                    {profile.name || "Buyer CECIZ GO"}
                  </h2>
                  {profile.approvalStatus && (
                    <StatusBadge
                      status={
                        profile.approvalStatus === "APPROVED"
                          ? "Approved"
                          : profile.approvalStatus === "REJECTED"
                            ? "Rejected"
                            : "Pending"
                      }
                    />
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  CECIZ GO buyer · {profile.selectedGo}
                </p>
              </div>
            </div>

            {profile.approvalStatus === "REJECTED" && (
              <div className="mt-4 rounded-xl border border-[#F6B8B8] bg-[#FDE3E3] p-3 text-xs text-[#9B2C2C]">
                <p className="font-bold">Akun ditolak oleh Admin</p>
                <p className="mt-0.5">
                  {profile.approvalRejectReason ||
                    "Silakan perbarui ID LINE dan grup LINE di bawah lalu simpan untuk mengajukan ulang."}
                </p>
              </div>
            )}

            {profile.approvalStatus === "PENDING" && (
              <div className="mt-4 rounded-xl border border-[#F6D28A] bg-[#FFF2D6] p-3 text-xs text-[#7A4F00]">
                Akun kamu sedang menunggu persetujuan Admin berdasarkan ID LINE & Group LINE.
              </div>
            )}

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="name">Display name</Label>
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
                  placeholder="Sign out & login Google ulang untuk memuat email"
                  readOnly
                  className="mt-2 h-11 bg-muted cursor-not-allowed"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="lineId">ID LINE</Label>
                  {isLineIdentityLocked && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E6B4A]">
                      <Lock className="size-3" />
                      Terverifikasi
                    </span>
                  )}
                </div>
                <Input
                  id="lineId"
                  value={displayLineId}
                  placeholder="ID LINE aktif kamu"
                  readOnly={isLineIdentityLocked}
                  onChange={(e) => {
                    if (!isLineIdentityLocked) setLineId(e.target.value);
                  }}
                  className={
                    isLineIdentityLocked
                      ? "mt-2 h-11 bg-muted cursor-not-allowed text-muted-foreground"
                      : "mt-2 h-11"
                  }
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
                <div className="flex items-center justify-between gap-2">
                  <Label>Group LINE</Label>
                  {isLineIdentityLocked && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E6B4A]">
                      <Lock className="size-3" />
                      Terkunci setelah Approval
                    </span>
                  )}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {(["GO 1", "GO 2"] as const).map((g) => (
                    <button
                      type="button"
                      key={g}
                      disabled={isLineIdentityLocked}
                      onClick={() => {
                        if (!isLineIdentityLocked) setSelectedGo(g);
                      }}
                      className={`flex h-11 items-center justify-center gap-2 rounded-lg border text-sm font-bold transition-colors ${
                        isLineIdentityLocked ? "cursor-not-allowed opacity-85" : "cursor-pointer"
                      } ${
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
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {isLineIdentityLocked
                    ? "ID LINE & Group LINE bersifat read-only setelah disetujui Admin. Hubungi Admin / CS jika ada perubahan identitas LINE."
                    : "Mengubah ID LINE atau Group LINE akan mengajukan ulang verifikasi akun ke Admin."}
                </p>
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

            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="mt-5 w-full sm:w-auto font-bold cursor-pointer"
            >
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {isSaving ? "Menyimpan..." : "Save changes"}
            </Button>
          </section>

          {/* FAQs Accordion (Fetched from /api/v1/content/faq) */}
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

        {/* Aside: Notifications, Support CS & Actions */}
        <aside className="space-y-5">
          {/* Pengaturan Notifikasi Web Push (PWA) & Email */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card space-y-4">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-deep">
                <BellRing className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-foreground">Notifikasi Real-Time</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  Terima pengingat tagihan, tenggat bayar, dan update status barang langsung di HP atau email.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">Web Push (PWA / Browser)</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isPushActive
                      ? "bg-[#DDF4E8] text-[#1E6B4A]"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isPushChecking ? "Memeriksa..." : isPushActive ? "Aktif" : "Nonaktif"}
                </span>
              </div>
              {!pushSupported ? (
                <p className="text-xs text-muted-foreground">
                  Browser ini belum mendukung Web Push. Di iPhone, tambahkan portal ini ke Home Screen terlebih dahulu.
                </p>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant={isPushActive ? "outline" : "default"}
                  disabled={isPushChecking || isPushWorking || (!isPushActive && isVapidLoading)}
                  onClick={handleTogglePush}
                  className="w-full font-bold cursor-pointer"
                >
                  {isPushWorking ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : isPushActive ? (
                    <BellOff className="size-3.5" />
                  ) : (
                    <BellRing className="size-3.5" />
                  )}
                  {isPushWorking
                    ? "Memproses..."
                    : isPushActive
                      ? "Matikan Web Push"
                      : "Aktifkan Web Push"}
                </Button>
              )}
            </div>

            <div className="rounded-lg border border-border bg-muted/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Mail className="size-3.5 text-primary-deep" />
                  Email Terhubung
                </span>
                <span className="rounded-full bg-[#E3EEFB] px-2 py-0.5 text-[10px] font-bold text-[#2F5C9E]">
                  Google
                </span>
              </div>
              <p className="mt-1 truncate text-xs font-medium text-foreground">
                {profile.email || "Belum ada email Google terhubung"}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Notifikasi email (invoice, verifikasi bayar, dan batas timbun) dikirim otomatis oleh server ke alamat email Google ini.
              </p>
            </div>
          </section>

          <section className="rounded-xl bg-sky-soft p-5">
            <h2 className="font-display font-bold text-foreground">Contact Admin / CS</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {contactDescription}
            </p>
            {contactUrl && (
              <Button
                asChild
                variant="outline"
                className="mt-4 w-full bg-surface font-bold hover:bg-surface/90"
              >
                <a href={contactUrl} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="size-4 text-[#1E6B4A]" />
                  {contactUrl.includes("wa.me") || contactUrl.includes("whatsapp")
                    ? "WhatsApp CS"
                    : "Hubungi Admin / CS"}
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
                to="/po-album"
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold hover:bg-muted"
              >
                <Disc3 className="size-4" />
                PO Album / CO Web
              </Link>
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
            onClick={handleLogout}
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
