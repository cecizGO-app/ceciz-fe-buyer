import { ArrowRight, Loader2, Quote, ShieldCheck } from "lucide-react";
import { StoryCarousel } from "@/components/story-carousel";
import { PublicStats } from "@/components/public-stats";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useSignInGoogleMutation } from "@/hooks/use-buyer-queries";
import { useBuyer } from "@/context/buyer-context";
import loginImage from "@/assets/ceciz-merch-showcase.jpg";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.35 12.2c0-.7-.06-1.2-.2-1.73H12v3.35h5.37a4.6 4.6 0 0 1-2 2.93l-.02.11 2.9 2.25.2.02c1.85-1.71 2.9-4.23 2.9-6.93ZM12 21.7c2.64 0 4.85-.87 6.46-2.37l-3.08-2.38c-.83.56-1.94.96-3.38.96-2.54 0-4.7-1.72-5.47-4.1l-.11.01-3.02 2.34-.04.1A9.76 9.76 0 0 0 12 21.7ZM6.53 13.8A5.9 5.9 0 0 1 6.2 12c0-.63.12-1.24.32-1.8v-.12L3.48 7.71l-.1.05A9.72 9.72 0 0 0 2.3 12c0 1.52.38 2.96 1.06 4.24l3.17-2.44ZM12 6.09c1.84 0 3.08.8 3.8 1.46l2.72-2.66C16.84 3.32 14.64 2.3 12 2.3a9.76 9.76 0 0 0-8.64 5.46l3.16 2.44c.78-2.39 2.94-4.11 5.48-4.11Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { showToast } = useBuyer();
  const googleSignIn = useSignInGoogleMutation();

  const handleGoogleLogin = () => {
    sessionStorage.removeItem("ceciz_signed_out");
    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname === "[::1]";

    if (isLocalhost) {
      localStorage.setItem("ceciz_oauth_pending", "true");
      window.location.assign("/ceciz-go-login");
      return;
    }

    googleSignIn.mutate("/?auth_callback=google", {
      onError: (err) => {
        showToast(err.message || "Gagal menghubungi server Google Login.");
      },
    });
  };

  return (
    <main className="min-h-screen bg-background text-foreground antialiased">
      {/* Header persis Lovable */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-24 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Brand />
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={googleSignIn.isPending}
              onClick={handleGoogleLogin}
              className="cursor-pointer font-bold border-[#CCDEF4] bg-[#FFFFFF] text-[#1E3A66] hover:bg-[#F0F6FC]"
            >
              {googleSignIn.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              <span>Masuk Google</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Story Carousel persis Lovable */}
      <StoryCarousel
        label="Cerita CECIZ GO"
        className="public-carousel"
        slides={[
          <section
            key="slide-1"
            className="public-story relative flex items-center overflow-hidden"
          >
            <img
              src={loginImage}
              alt="Ilustrasi konsep koleksi album, photocard, dan aksesori pastel"
              width={1600}
              height={1008}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="public-photo-scrim absolute inset-0" />
            <div className="relative mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8">
              <p className="text-xs font-bold uppercase text-primary-deep">
                Your little house of K-pop ♡
              </p>
              <h1 className="mt-4 font-display text-5xl font-extrabold leading-tight text-primary-deep sm:text-6xl">
                CECIZ GO
              </h1>
              <p className="mt-4 max-w-sm text-lg font-semibold text-foreground">
                Dari wishlist jadi koleksi kesayangan.
              </p>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-foreground">
                Album, photocard & merchandise BOYNEXTDOOR — temani perjalanan koleksimu bersama CECIZ.
              </p>
              <Button
                size="lg"
                disabled={googleSignIn.isPending}
                onClick={handleGoogleLogin}
                className="mt-6 bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer"
              >
                {googleSignIn.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <GoogleIcon />
                )}
                <span>Continue with Google</span>
                <ArrowRight className="size-4" />
              </Button>
              <p className="mt-4 text-xs text-muted-foreground">
                Ilustrasi merchandise · bukan foto produk resmi
              </p>
            </div>
          </section>,
          <section
            key="slide-2"
            className="public-story flex items-center bg-[#FFF2D6]"
          >
            <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8">
              <p className="text-xs font-bold uppercase text-[#7A4F00]">
                From our little home to yours
              </p>
              <h2 className="mt-4 max-w-2xl font-display text-4xl font-extrabold leading-tight sm:text-5xl text-foreground">
                1+ years of collecting
                <br />
                happy moments.
              </h2>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#5B6B85]">
                600+ batch, 1k+ paket domestic–overseas, dan 300+ testimoni. Terima kasih sudah
                bertumbuh bersama CECIZ ♡
              </p>
              <Button
                size="lg"
                disabled={googleSignIn.isPending}
                onClick={handleGoogleLogin}
                className="mt-7 bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer"
              >
                <span>Gabung CECIZ GO</span>
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </section>,
          <section
            key="slide-3"
            className="public-story flex items-center bg-[#E2ECF9]"
          >
            <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8">
              <p className="text-xs font-bold uppercase text-primary-deep">
                Buyer stories · komunitas CECIZ
              </p>
              <Quote className="mt-5 size-12 text-primary-deep" />
              <h2 className="mt-4 max-w-2xl font-display text-3xl font-bold leading-tight sm:text-4xl text-foreground">
                “Semua status batch, invoice tax, dan resi
                <br className="hidden sm:block" /> terpantau rapi di satu tempat.”
              </h2>
              <p className="mt-5 text-sm text-[#5B6B85]">
                Pengalaman belanja group order yang aman, transparan, dan terintegrasi langsung dengan tim Admin CECIZ GO.
              </p>
              <Button
                variant="outline"
                disabled={googleSignIn.isPending}
                onClick={handleGoogleLogin}
                className="mt-7 font-bold cursor-pointer border-[#CCDEF4] bg-[#FFFFFF] text-[#1E3A66] hover:bg-[#F0F6FC]"
              >
                <span>Mulai koleksimu</span>
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </section>,
        ]}
      />

      {/* Public Stats persis Lovable */}
      <PublicStats />

      {/* Marquee Ribbon — continuous seamless loop */}
      <section className="overflow-hidden border-y border-[#ADC9EE]/45 bg-[#E2ECF9] py-3.5 select-none" aria-hidden="true">
        <div className="merch-marquee flex items-center">
          {/* Dual track for 100% continuous infinite loop */}
          <div className="flex shrink-0 items-center gap-5 pr-5 text-sm font-bold text-primary-deep tracking-wide">
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={`a-${i}`} className="inline-flex items-center gap-5 whitespace-nowrap">
                <span>BOYNEXTDOOR</span>
                <span className="text-[#3F6FB5]/70 text-xs">♡</span>
                <span>ALBUMS</span>
                <span className="text-[#3F6FB5]/70 text-xs">♡</span>
                <span>PHOTOCARDS</span>
                <span className="text-[#3F6FB5]/70 text-xs">♡</span>
                <span>OFFICIAL MD</span>
                <span className="text-[#3F6FB5]/70 text-xs">♡</span>
                <span>CECIZ GO</span>
                <span className="text-[#3F6FB5]/70 text-xs">♡</span>
              </span>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-5 pr-5 text-sm font-bold text-primary-deep tracking-wide">
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={`b-${i}`} className="inline-flex items-center gap-5 whitespace-nowrap">
                <span>BOYNEXTDOOR</span>
                <span className="text-[#3F6FB5]/70 text-xs">♡</span>
                <span>ALBUMS</span>
                <span className="text-[#3F6FB5]/70 text-xs">♡</span>
                <span>PHOTOCARDS</span>
                <span className="text-[#3F6FB5]/70 text-xs">♡</span>
                <span>OFFICIAL MD</span>
                <span className="text-[#3F6FB5]/70 text-xs">♡</span>
                <span>CECIZ GO</span>
                <span className="text-[#3F6FB5]/70 text-xs">♡</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Welcome Neighborhood Section — Enhanced Aesthetic Surface */}
      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-[#CCDEF4] bg-gradient-to-br from-[#FFFFFF] via-[#F4F8FD] to-[#E6F0FC] p-7 shadow-[0_4px_24px_rgba(41,69,106,0.06)] sm:p-10">
          {/* Gentle ambient decorative lighting */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-[#86B0E6]/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-16 size-72 rounded-full bg-[#FFF2D6]/50 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(#3F6FB5_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.035]"
          />

          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#1E3A66] sm:text-3xl">
                Welcome to the neighborhood.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5B6B85] sm:text-base">
                Satu portal terpusat untuk pantau pesanan group order, invoice tax transparan, dan
                live status paketmu hingga sampai ke tanganmu.
              </p>
            </div>

            <div className="relative z-10 flex shrink-0 items-center gap-3">
              <Button
                size="lg"
                disabled={googleSignIn.isPending}
                onClick={handleGoogleLogin}
                className="h-12 cursor-pointer bg-[#3F6FB5] px-6 text-sm font-bold text-white shadow-md transition-all hover:bg-[#2F5C9E] hover:shadow-lg"
              >
                {googleSignIn.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <GoogleIcon />
                )}
                <span>Continue with Google</span>
              </Button>
            </div>
          </div>

          <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3 border-t border-[#CCDEF4]/60 pt-4 text-xs font-medium text-[#5B6B85]">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="size-4 shrink-0 text-[#1E6B4A]" />
              Akun Google digunakan aman untuk autentikasi data pesananmu
            </span>
          </div>
        </div>
      </section>

      {/* Footer persis Lovable */}
      <footer className="border-t border-[#E3EAF4] px-5 py-5 text-center text-xs text-[#5B6B85]">
        CECIZ GO ♡ Made with lots of love.
      </footer>
    </main>
  );
}

export default LoginPage;
