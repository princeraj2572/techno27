"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

// Three framed photos from last year around the hero logo.
//  - md and up: they float in from the edges behind the logo and drift with the mouse (max ±12px, rAF-throttled).
//  - phones: a small fanned stack under the buttons; the drift comes from scroll (CSS .sd-drift-slow, no listener).
// Reduced motion: no entrance, no drift. The logo stays the LCP image, so none of these are priority.
const NOISE = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E\")";

const PHOTOS = [
  { src: "/images/about/hero-pause-concert.webp", alt: "PAUSE performing live at the fest, 2026", w: 1600, h: 1065, frame: "polaroid", depth: 1, pos: "md:left-[3%] md:top-[9%] md:w-[19vw] md:-rotate-[9deg]", from: "hp-from-left" },
  { src: "/images/about/junoon-confetti.webp", alt: "Confetti over the night show headliner, 2026", w: 1068, h: 1600, frame: "stamp", depth: -0.8, pos: "md:right-[4%] md:top-[7%] md:w-[13vw] md:rotate-[8deg]", from: "hp-from-right" },
  { src: "/images/about/robo-war.webp", alt: "Robots in the Robo War arena at Robovation, 2026", w: 1600, h: 1065, frame: "polaroid", depth: 0.6, pos: "md:left-[7%] md:bottom-[17%] md:w-[16vw] md:rotate-[6deg]", from: "hp-from-left" },
] as const;

export function HeroPhotos() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 768px)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    let raf = 0, x = 0, y = 0;
    const onMove = (e: PointerEvent) => {
      x = (e.clientX / window.innerWidth - 0.5) * 2; // -1..1
      y = (e.clientY / window.innerHeight - 0.5) * 2;
      raf ||= requestAnimationFrame(() => {
        raf = 0;
        el.style.setProperty("--px", `${(x * 12).toFixed(1)}px`);
        el.style.setProperty("--py", `${(y * 12).toFixed(1)}px`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div ref={ref} className="hero-photos pointer-events-none relative mt-8 flex justify-center md:absolute md:inset-0 md:mt-0 md:block">
      {PHOTOS.map((p, i) => (
        <figure
          key={p.src}
          className={`hp-photo ${p.from} relative w-[30%] max-w-[140px] md:absolute md:max-w-none ${p.pos} ${["-rotate-6", "rotate-3 -mx-3 z-10", "rotate-[8deg]"][i]}`}
          style={{ ["--depth" as string]: p.depth, ["--i" as string]: i }}
        >
          <div className={p.frame === "stamp" ? "stamp-shadow" : "border-[3px] border-[#1c1812] bg-[#f5edd8] p-1.5 pb-5 shadow-[6px_6px_0_0_#1c1812] md:p-2 md:pb-7"}>
            <div className={p.frame === "stamp" ? "stamp-cut bg-[#fde9bd] p-2" : ""}>
              <div className="relative overflow-hidden">
                <Image src={p.src} alt={p.alt} width={p.w} height={p.h} sizes="(min-width: 768px) 20vw, 30vw" className="h-auto w-full object-cover" />
                {/* film grain over the photo */}
                <span aria-hidden className="absolute inset-0 opacity-40 mix-blend-overlay" style={{ backgroundImage: NOISE }} />
              </div>
            </div>
          </div>
        </figure>
      ))}
    </div>
  );
}
