import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function StoryCarousel({
  slides,
  label,
  className,
}: {
  slides: ReactNode[];
  label: string;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [touch, setTouch] = useState<number | null>(null);

  const next = (direction: number) =>
    setIndex((i) => (i + direction + slides.length) % slides.length);

  useEffect(() => {
    if (!playing || hovered || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6500);
    return () => window.clearInterval(timer);
  }, [playing, hovered, slides.length]);

  return (
    <section
      aria-label={label}
      aria-roledescription="carousel"
      className={cn("relative overflow-hidden", className)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
      onTouchStart={(e) => setTouch(e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const end = e.changedTouches[0]?.clientX;
        if (touch !== null && end !== undefined && Math.abs(end - touch) > 45) {
          next(end < touch ? 1 : -1);
        }
        setTouch(null);
      }}
    >
      {slides.map((slide, i) => (
        <div
          key={i}
          hidden={i !== index}
          aria-label={`${i + 1} / ${slides.length}`}
          className="story-enter h-full w-full"
        >
          {slide}
        </div>
      ))}
      <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2">
        <Button
          size="icon"
          variant="secondary"
          className="size-8"
          aria-label="Slide sebelumnya"
          onClick={() => next(-1)}
        >
          <ChevronLeft className="size-4" />
        </Button>
        {slides.map((_, i) => (
          <Button
            key={i}
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label={`Buka slide ${i + 1}`}
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          >
            <span
              className={cn(
                "h-2 rounded-full transition-all",
                i === index ? "w-5 bg-primary-deep" : "w-2 bg-primary-deep/35"
              )}
            />
          </Button>
        ))}
        <Button
          size="icon"
          variant="secondary"
          className="size-8"
          aria-label="Slide berikutnya"
          onClick={() => next(1)}
        >
          <ChevronRight className="size-4" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="size-8"
          aria-label={playing ? "Jeda slide" : "Putar slide"}
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? <Pause className="size-3" /> : <Play className="size-3" />}
        </Button>
      </div>
    </section>
  );
}

export default StoryCarousel;
