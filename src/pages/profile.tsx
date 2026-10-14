import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  Camera,
  Check,
  CircleHelp,
  ExternalLink,
  History,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Moon,
  Palette,
  Receipt,
  Save,
  Sun,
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

const faqs = [
  [
    "How do I join a GO?",
    "Choose an open group order shared by CECIZ GO and follow the order instructions. Your confirmed item will then appear in My Orders.",
  ],
  [
    "How do I pay?",
    "Open an unpaid invoice, tap Pay Now, choose a payment method, and upload clear proof of payment.",
  ],
  [
    "When is the payment deadline?",
    "Every invoice shows its own deadline. Please pay before the listed date to keep your order active.",
  ],
  [
    "How does tracking work?",
    "Tracking follows the shared batch from the seller through the warehouse, Indonesia arrival, admin handling, and completion.",
  ],
  [
    "Why do I have a tax bill?",
    "Some imported batches have a separate tax charge. You will only see the final amount relevant to your items.",
  ],
  [
    "What happens with late payment?",
    "Contact CS as soon as possible. Late payments are handled according to the rules announced for that batch (denda Rp2.000/hari berlaku).",
  ],
  [
    "Can I cancel an order?",
    "Group orders are generally final once submitted. Contact CS for help with exceptional circumstances.",
  ],
];

export function ProfilePage() {
  const navigate = useNavigate();
  const { profile, updateProfile, logout, theme, setTheme, language, setLanguage } = useBuyer();

  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [picture, setPicture] = useState<string>();
  const [pictureError, setPictureError] = useState("");
  const pictureInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (picture) URL.revokeObjectURL(picture);
  }, [picture]);

  const handleSave = () => {
    updateProfile({
      name,
      phone,
    });
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <AppShell>
      <PageHeader
        title="Profile"
        description="Keep your photo and contact details up to date."
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_.8fr]">
        <div className="space-y-5">
          {/* Main Profile Info & Form */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-cream font-display text-xl font-bold text-foreground">
                {picture ? (
                  <img
                    src={picture}
                    alt="Buyer profile picture"
                    className="size-full object-cover"
                  />
                ) : (
                  profile.name.charAt(0) || "NA"
                )}
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-foreground">{profile.name}</h2>
                <p className="text-sm text-muted-foreground">CECIZ GO buyer · {profile.selectedGo}</p>
                <input
                  ref={pictureInput}
                  type="file"
                  accept="image/*"
                  aria-label="Choose profile picture"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (!file.type.startsWith("image/")) {
                      setPictureError("Please choose an image file.");
                      e.target.value = "";
                      return;
                    }
                    setPictureError("");
                    setPicture(URL.createObjectURL(file));
                    e.target.value = "";
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 font-bold cursor-pointer"
                  onClick={() => pictureInput.current?.click()}
                >
                  <Camera className="size-4" />
                  {picture ? "Edit picture" : "Add picture"}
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
                  value={name}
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
                <Label htmlFor="phone">Phone number</Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-2 h-11"
                />
              </div>
            </div>

            <Button onClick={handleSave} className="mt-5 w-full sm:w-auto font-bold cursor-pointer">
              <Save className="size-4" />
              {language === "id" ? "Simpan Perubahan" : "Save changes"}
            </Button>
          </section>

          {/* Preferences: Theme & Language */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex items-center gap-2">
              <Palette className="size-5 text-primary" />
              <h2 className="font-display text-lg font-bold text-foreground">
                {language === "id" ? "Pengaturan Tampilan & Bahasa" : "Display & Language Settings"}
              </h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {language === "id"
                ? "Sesuaikan mode tampilan terang/gelap serta bahasa antarmuka buyer portal."
                : "Customize light/dark mode and interface language for the buyer portal."}
            </p>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {/* Theme Selection */}
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {language === "id" ? "Mode Tampilan" : "Theme Mode"}
                </Label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition-all cursor-pointer ${
                      theme === "light"
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border bg-surface text-foreground hover:bg-muted"
                    }`}
                  >
                    <Sun className="size-4" />
                    <span>{language === "id" ? "Terang" : "Light"}</span>
                    {theme === "light" && <Check className="size-3.5 ml-auto" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition-all cursor-pointer ${
                      theme === "dark"
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border bg-surface text-foreground hover:bg-muted"
                    }`}
                  >
                    <Moon className="size-4" />
                    <span>{language === "id" ? "Gelap" : "Dark"}</span>
                    {theme === "dark" && <Check className="size-3.5 ml-auto" />}
                  </button>
                </div>
              </div>

              {/* Language Selection */}
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {language === "id" ? "Bahasa Antarmuka" : "Interface Language"}
                </Label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLanguage("id")}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition-all cursor-pointer ${
                      language === "id"
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border bg-surface text-foreground hover:bg-muted"
                    }`}
                  >
                    <span className="text-base leading-none">🇮🇩</span>
                    <span>Indonesia</span>
                    {language === "id" && <Check className="size-3.5 ml-auto" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage("en")}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition-all cursor-pointer ${
                      language === "en"
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border bg-surface text-foreground hover:bg-muted"
                    }`}
                  >
                    <span className="text-base leading-none">🇬🇧</span>
                    <span>English</span>
                    {language === "en" && <Check className="size-3.5 ml-auto" />}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* FAQs Accordion */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex items-center gap-2">
              <CircleHelp className="size-5 text-primary-deep" />
              <h2 className="font-display text-lg font-bold text-foreground">
                Frequently asked questions
              </h2>
            </div>
            <Accordion type="single" collapsible className="mt-3">
              {faqs.map(([q, a], i) => (
                <AccordionItem value={`q${i}`} key={q}>
                  <AccordionTrigger className="text-left font-semibold">{q}</AccordionTrigger>
                  <AccordionContent className="leading-relaxed text-muted-foreground">
                    {a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </div>

        {/* Aside: Support CS & Actions */}
        <aside className="space-y-5">
          <section className="rounded-xl bg-sky-soft p-5">
            <h2 className="font-display font-bold text-foreground">Contact Admin / CS</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Questions about a batch? Our team can help.
            </p>
            <Button
              asChild
              variant="outline"
              className="mt-4 w-full bg-surface font-bold hover:bg-surface/90"
            >
              <a
                href="https://wa.me/6281234567890?text=Halo%20Admin%20CECIZ%20GO%2C%20saya%20butuh%20bantuan%20terkait%20pesanan"
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="size-4 text-[#1E6B4A]" />
                WhatsApp CS
                <ExternalLink className="size-4 ml-1" />
              </a>
            </Button>
            <a
              href="mailto:hello@cecizgo.example"
              className="mt-3 flex items-center justify-center gap-2 text-sm font-semibold text-primary-deep hover:underline"
            >
              <Mail className="size-4" />
              hello@cecizgo.example
            </a>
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
