import { useState } from "react";
import { Link, Navigate } from "react-router";
import { PartyPopper, CheckCircle2, Loader2 } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBuyer } from "@/context/buyer-context";

type Step = "form" | "approved";

export function OnboardingPage() {
  const { profile, isLoggedIn, submitOnboarding } = useBuyer();
  const [step, setStep] = useState<Step>("form");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    dn: profile.lineDn || profile.name || "",
    lineId: profile.lineId || "",
    phone: profile.phone || "",
    address: profile.address || "",
    group: profile.selectedGo || ("GO 1" as "GO 1" | "GO 2"),
  });

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  // Jika akun sudah pernah onboarding sebelumnya (bukan baru saja submit di sesi ini), langsung ke Dashboard
  if (step === "form" && profile.onboardingStatus === "approved" && !isSubmitting) {
    return <Navigate to="/" replace />;
  }

  const valid = Boolean(form.dn.trim() && form.lineId.trim() && form.group);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await submitOnboarding({
        lineDn: form.dn.trim(),
        lineId: form.lineId.trim(),
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
        selectedGo: form.group,
      });
      setStep("approved");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-5 py-10 antialiased">
      <div className="w-full max-w-md">
        <div className="flex justify-center">
          <Brand />
        </div>
        <div className="mt-8 rounded-xl border border-border bg-card p-6 shadow-card sm:p-8">
          {step === "form" && (
            <form onSubmit={handleSubmit}>
              <p className="text-sm font-bold text-primary-deep">Registrasi Awal Buyer</p>
              <h1 className="mt-2 font-display text-2xl font-bold text-foreground">
                Lengkapi data akunmu
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {profile.email ? (
                  <>
                    Masuk menggunakan email Google{" "}
                    <span className="font-semibold text-foreground">{profile.email}</span>. Data di
                    bawah ini akan tersimpan ke database untuk pencocokan order oleh Admin.
                  </>
                ) : (
                  "Lengkapi identitas LINE dan kontakmu agar pesanan terhubung langsung dengan sistem Admin CECIZ GO."
                )}
              </p>

              <div className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="dn">Display Name / DN LINE *</Label>
                  <Input
                    id="dn"
                    placeholder="Masukkan nama tampilan / DN LINE kamu"
                    value={form.dn}
                    onChange={(e) => setForm({ ...form, dn: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="line">ID LINE *</Label>
                  <Input
                    id="line"
                    placeholder="Masukkan ID LINE aktif kamu"
                    value={form.lineId}
                    onChange={(e) => setForm({ ...form, lineId: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Nomor WhatsApp (Opsional)</Label>
                  <Input
                    id="phone"
                    placeholder="Contoh: 0812xxxxxxxx"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="address">Alamat Pengiriman (Opsional)</Label>
                  <Input
                    id="address"
                    placeholder="Kota / alamat lengkap pengiriman"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Pilih Group LINE</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {(["GO 1", "GO 2"] as const).map((g) => (
                      <button
                        type="button"
                        key={g}
                        onClick={() => setForm({ ...form, group: g })}
                        className={`flex h-12 items-center justify-center gap-2 rounded-lg border text-sm font-bold transition-colors cursor-pointer ${
                          form.group === g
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
                <span>Simpan & Aktifkan Akun</span>
              </Button>
            </form>
          )}

          {step === "approved" && (
            <div className="text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-primary-soft text-primary-deep">
                <PartyPopper className="size-7" />
              </span>
              <h1 className="mt-5 font-display text-2xl font-bold text-foreground">
                Selamat datang, {form.dn}! 🎉
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Profil buyer kamu sudah tersimpan dan terhubung ke{" "}
                <span className="font-semibold text-foreground">{form.group}</span>. Selanjutnya
                kamu cukup login dengan akun Google tanpa perlu registrasi ulang.
              </p>
              <Button asChild size="lg" className="mt-7 h-12 w-full font-bold">
                <Link to="/">Masuk ke Dashboard</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default OnboardingPage;
