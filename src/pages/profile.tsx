import { useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  CheckCircle2,
  CircleHelp,
  ExternalLink,
  History,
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
} from "@/hooks/use-buyer-queries";

export function ProfilePage() {
  const navigate = useNavigate();
  const { profile, updateProfile, logout } = useBuyer();

  const { data: apiFaqs = [], isLoading: isFaqLoading } = useFaqQuery();
  const { data: csContact } = useCsContactQuery();

  const rawWaDigits = (csContact?.whatsapp || csContact?.phone || "").replace(/[^\d]/g, "");
  const waUrl =
    csContact?.url ||
    (rawWaDigits ? `https://wa.me/${rawWaDigits}` : undefined);

  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [lineId, setLineId] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [selectedGo, setSelectedGo] = useState<"GO 1" | "GO 2" | null>(null);

  const displayName = name ?? profile.name;
  const displayPhone = phone ?? profile.phone;
  const displayLineId = lineId ?? profile.lineId;
  const displayAddress = address ?? (profile.address || "");
  const displayGo = selectedGo ?? profile.selectedGo;
  const avatarSrc = profile.image || "";

  const handleSave = () => {
    updateProfile({
      name: displayName,
      lineDn: displayName,
      phone: displayPhone,
      lineId: displayLineId,
      address: displayAddress,
      selectedGo: displayGo,
    });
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
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Mengubah ID LINE atau Group LINE akan mengajukan ulang verifikasi akun ke Admin.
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

            <Button onClick={handleSave} className="mt-5 w-full sm:w-auto font-bold cursor-pointer">
              <Save className="size-4" />
              Save changes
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
