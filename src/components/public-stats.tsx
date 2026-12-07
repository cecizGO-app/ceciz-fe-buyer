import { useEffect, useState } from "react";

const stats = [
  { value: 1, label: "Years together", suffix: "+" },
  { value: 600, label: "Batch handled", suffix: "+" },
  { value: 1000, label: "Paket domestic–overseas", suffix: "+" },
  { value: 300, label: "Buyer testimonies", suffix: "+" },
];

export function PublicStats() {
  const [progress, setProgress] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 1
      : 0
  );

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min((now - start) / 1400, 1);
      setProgress(1 - Math.pow(1 - p, 3));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <section className="border-y border-border bg-surface px-5 py-7 sm:py-9">
      <div className="mx-auto max-w-6xl">
        <p className="mb-5 text-center text-xs font-bold uppercase text-primary-deep">
          A little love, a lot of happy packages
        </p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p
                className="font-display text-3xl font-extrabold text-primary-deep sm:text-4xl"
                aria-label={`${s.value}${s.suffix}`}
              >
                {s.value === 1000 && progress === 1 ? "1k" : Math.round(s.value * progress)}
                {s.suffix}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default PublicStats;
