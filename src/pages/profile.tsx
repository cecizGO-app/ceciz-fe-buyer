import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  Camera,
  CircleHelp,
  ExternalLink,
  History,
  Loader2,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Receipt,
  Save,
  WalletCards,
} from "lucide-react";
import { AppShell, PageHeader } from "@/components/buyer-ui";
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
  useUploadImageMutation,
} from "@/hooks/use-buyer-queries";

export function ProfilePage() {
  const navigate = useNavigate();
  const { profile, updateProfile, logout } = useBuyer();

  const { data: apiFaqs = [], isLoading: isFaqLoading } = useFaqQuery();
  const { data: csContact } = useCsContactQuery();
  const uploadImageMutation = useUploadImageMutation();

  const rawWaDigits = (csContact?.whatsapp || csContact?.phone || "").replace(/[^\d]/g, "");
  const waUrl =
    csContact?.url ||
    (rawWaDigits ? `https://wa.me/${rawWaDigits}` : undefined);

  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [lineId, setLineId] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [picture, setPicture] = useState<string>();
  const [pictureError, setPictureError] = useState("");
  const pictureInput = useRef<HTMLInputElement>(null);

  const displayName = name ?? profile.name;
  const displayPhone = phone ?? profile.phone;
  const displayLineId = lineId ?? profile.lineId;
  const displayAddress = address ?? (profile.address || "");
  const avatarSrc = picture || profile.image || "";

  useEffect(
    () => () => {
      if (picture && picture.startsWith("blob:")) {
        URL.revokeObjectURL(picture);
      }
    },
    [picture]
  );

  const handleSave = () => {
    updateProfile({
      name: displayName,
      lineDn: displayName,
      phone: displayPhone,
      lineId: displayLineId,
      address: displayAddress,
      ...(picture && !picture.startsWith("blob:") ? { image: picture } : {}),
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
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-foreground">
                  {profile.name || "Buyer CECIZ GO"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  CECIZ GO buyer · {profile.selectedGo}
                </p>
                <input
                  ref={pictureInput}
                  type="file"
                  accept="image/*"
                  aria-label="Choose profile picture"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (!file.type.startsWith("image/")) {
                      setPictureError("Pilih file gambar (JPG/PNG/WEBP).");
                      e.target.value = "";
                      return;
                    }
                    setPictureError("");
                    const localPreview = URL.createObjectURL(file);
                    setPicture(localPreview);
                    e.target.value = "";
                    try {
                      const uploadedUrl = await uploadImageMutation.mutateAsync(file);
                      if (uploadedUrl) {
                        setPicture(uploadedUrl);
                        updateProfile({ image: uploadedUrl });
                      }
                    } catch {
                      // Preview lokal tetap tampil jika upload R2 tidak diizinkan untuk role buyer
                    }
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={uploadImageMutation.isPending}
                  className="mt-2 font-bold cursor-pointer"
                  onClick={() => pictureInput.current?.click()}
                >
                  {uploadImageMutation.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Camera className="size-4" />
                  )}
                  {avatarSrc ? "Edit picture" : "Add picture"}
                </Button>
              </div>
            </div>
            {pictureError && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {pictureError}
              </p>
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
