import { Link, useNavigate } from "react-router";
import { ArrowRight, Quote, ShieldCheck, Sparkles } from "lucide-react";
import { StoryCarousel } from "@/components/story-carousel";
import { PublicStats } from "@/components/public-stats";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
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
  const navigate = useNavigate();
  const { loginAsDemo } = useBuyer();

  const handleDirectDemo = () => {
    loginAsDemo();
    navigate("/");
  };

  return (
    <main className="min-h-screen bg-background text-foreground antialiased">
      {/* Header persis Lovable */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-24 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Brand />
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="cursor-pointer font-bold border-[#CCDEF4] bg-[#FFFFFF] text-[#1E3A66] hover:bg-[#F0F6FC]"
            >
              <Link to="/register">
                <GoogleIcon />
                <span>Masuk Google</span>
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDirectDemo}
              title="Akses cepat ke Dashboard tanpa registrasi ulang"
              className="hidden sm:inline-flex text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <Sparkles className="size-3.5 mr-1 text-[#3F6FB5]" />
              Demo Buyer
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
                asChild
                size="lg"
                className="mt-6 bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer"
              >
                <Link to="/register">
                  <GoogleIcon />
                  <span>Continue with Google</span>
                  <ArrowRight className="size-4" />
                </Link>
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
                asChild
                size="lg"
                className="mt-7 bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer"
              >
                <Link to="/register">
                  <span>Gabung CECIZ GO</span>
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </section>,
          <section
            key="slide-3"
            className="public-story flex items-center bg-[#E2ECF9]"
          >
            <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8">
              <p className="text-xs font-bold uppercase text-primary-deep">
                Buyer stories · contoh tampilan
              </p>
              <Quote className="mt-5 size-12 text-primary-deep" />
              <h2 className="mt-4 max-w-2xl font-display text-3xl font-bold leading-tight sm:text-4xl text-foreground">
                [Cerita buyer tentang pengalaman
                <br className="hidden sm:block" /> belanja bersama CECIZ]
              </h2>
              <p className="mt-5 text-sm text-[#5B6B85]">
                [Nama buyer · Foto paket · Ulasan asli dengan izin]
              </p>
              <Button
                asChild
                variant="outline"
                className="mt-7 font-bold cursor-pointer border-[#CCDEF4] bg-[#FFFFFF] text-[#1E3A66] hover:bg-[#F0F6FC]"
              >
                <Link to="/register">
                  <span>Mulai koleksimu</span>
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </section>,
        ]}
      />

      {/* Public Stats persis Lovable */}
      <PublicStats />

      {/* Marquee Ribbon persis Lovable */}
      <section className="overflow-hidden bg-[#E2ECF9] py-4" aria-hidden="true">
        <div className="merch-marquee flex w-max gap-10 text-sm font-bold text-primary-deep">
          {Array.from({ length: 4 }, (_, i) => (
            <span key={i}>BOYNEXTDOOR ♡ ALBUMS ♡ PHOTOCARDS ♡ OFFICIAL MD ♡ CECIZ GO ♡</span>
          ))}
        </div>
      </section>

      {/* Welcome Neighborhood Section persis Lovable */}
      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground">
              Welcome to the neighborhood.
            </h2>
            <p className="mt-2 text-sm text-[#5B6B85]">
              Satu tempat untuk order, pembayaran, dan kabar paketmu.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              asChild
              size="lg"
              className="bg-[#3F6FB5] hover:bg-[#2F5C9E] text-white font-bold cursor-pointer"
            >
              <Link to="/register">
                <GoogleIcon />
                <span>Continue with Google</span>
              </Link>
            </Button>
          </div>
        </div>
        <p className="mt-6 flex items-center gap-2 text-xs text-[#5B6B85]">
          <ShieldCheck className="size-4 shrink-0 text-[#1E6B4A]" />
          Akun Google digunakan untuk mengakses pesanan GO kamu.
        </p>
      </section>

      {/* Footer persis Lovable */}
      <footer className="border-t border-[#E3EAF4] px-5 py-5 text-center text-xs text-[#5B6B85]">
        CECIZ GO ♡ Made for your collection.
      </footer>
    </main>
  );
}

export default LoginPage;
