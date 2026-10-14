import { useState } from "react";
import { Link } from "react-router";
import { Clock, PartyPopper, CheckCircle2 } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBuyer } from "@/context/buyer-context";

type Step = "form" | "waiting" | "approved";

export function OnboardingPage() {
  const { updateProfile, loginAsDemo } = useBuyer();
  const [step, setStep] = useState<Step>("form");
  const [form, setForm] = useState({ dn: "Naya Azzahra", lineId: "naya_kpop", group: "GO 1" });
  const valid = form.dn.trim() && form.lineId.trim() && form.group;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (valid) {
      updateProfile({
        name: form.dn,
        lineDn: form.dn,
        lineId: form.lineId,
        selectedGo: form.group as "GO 1" | "GO 2",
        onboardingStatus: "pending_approval",
      });
      setStep("waiting");
    }
  };

  const handleSimulateApprove = () => {
    loginAsDemo();
    updateProfile({
      name: form.dn || "Naya Azzahra",
      lineDn: form.dn || "Naya Azzahra",
      lineId: form.lineId || "naya_kpop",
      selectedGo: (form.group as "GO 1" | "GO 2") || "GO 1",
      onboardingStatus: "approved",
    });
    setStep("approved");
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
              <p className="text-sm font-bold text-primary-deep">Pengajuan akun</p>
              <h1 className="mt-2 font-display text-2xl font-bold text-foreground">
                Lengkapi data kamu
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Masuk sebagai <span className="font-semibold text-foreground">naya.demo@gmail.com</span>. Data ini dipakai admin untuk memverifikasi akunmu.
              </p>
              <div className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="dn">DN LINE</Label>
                  <Input
                    id="dn"
                    placeholder="Contoh: naya 🐰"
                    value={form.dn}
                    onChange={(e) => setForm({ ...form, dn: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="line">ID LINE</Label>
                  <Input
                    id="line"
                    placeholder="Contoh: nayaa.go"
                    value={form.lineId}
                    onChange={(e) => setForm({ ...form, lineId: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Group</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {["GO 1", "GO 2"].map((g) => (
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
                disabled={!valid}
                className="mt-7 h-12 w-full font-bold cursor-pointer"
              >
                Kirim Pengajuan
              </Button>
            </form>
          )}

          {step === "waiting" && (
            <div className="text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-cream text-foreground">
                <Clock className="size-7" />
              </span>
              <h1 className="mt-5 font-display text-2xl font-bold text-foreground">
                Menunggu persetujuan admin
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Pengajuanmu sudah kami terima. Mohon tunggu, admin akan memverifikasi akunmu segera.
              </p>
              <dl className="mt-6 space-y-2 rounded-lg bg-surface p-4 text-left text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">DN LINE</dt>
                  <dd className="font-semibold">{form.dn}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">ID LINE</dt>
                  <dd className="font-semibold">{form.lineId}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Group</dt>
                  <dd className="font-semibold">{form.group}</dd>
                </div>
              </dl>
              <Button
                variant="outline"
                className="mt-6 w-full font-bold cursor-pointer"
                onClick={handleSimulateApprove}
              >
                Simulasikan admin approve
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">
                Tombol ini hanya untuk demo prototype.
              </p>
            </div>
          )}

          {step === "approved" && (
            <div className="text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-primary-soft text-primary-deep">
                <PartyPopper className="size-7" />
              </span>
              <h1 className="mt-5 font-display text-2xl font-bold text-foreground">
                Selamat datang, {form.dn || "Naya"}! 🎉
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Akunmu sudah disetujui admin. Kamu resmi bergabung di{" "}
                <span className="font-semibold text-foreground">{form.group}</span>. Sekarang kamu
                bisa cek order, tagihan, dan tracking di satu tempat.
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
