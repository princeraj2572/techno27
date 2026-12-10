import Image from "next/image";

// Each event's own "savage" character: a transparent cut-out in the event's theme colours and its state's dress.
// Files live in public/images/events/chars/<slug>.webp (all ~1100px tall).
const STARS = new Set([
  "antaragni", "beat-battle", "business-quiz", "codigo", "designathon", "game-paradise", "ideathon", "kalakriti",
  "masterchef", "retail-sale-visual-merchandise", "riwayat-fashion-show", "roadies", "robovation",
  "startup-business-plan", "techlab", "voice-of-youth",
]);
export const hasStar = (slug: string) => STARS.has(slug);
const src = (slug: string) => `/images/events/chars/${slug}.webp`;

// Hero: stands in the right margin beside the 1024px column; wide screens only, same sizing as the landing SideCast.
export function HeroStar({ slug }: { slug: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden min-[1360px]:block">
      <div className="sd-drift-slow absolute bottom-0 right-2 w-[min(250px,calc((100vw-1024px)/2-16px))]">
        <Image src={src(slug)} alt="" width={730} height={1100} sizes="250px" className="h-auto w-full drop-shadow-[6px_6px_0_rgba(0,0,0,.35)]" />
      </div>
    </div>
  );
}

// Join section: the character next to the ticket with a speech bubble. Shows on every screen size.
export function JoinStar({ slug, line, ink }: { slug: string; line?: string; ink: string }) {
  return (
    <div className="relative mx-auto w-40 shrink-0 sm:mx-0 sm:w-56">
      {line && (
        <p className="absolute -top-3 left-1/2 z-10 w-max max-w-[13rem] -translate-x-1/2 -rotate-3 border-2 border-black bg-white px-3 py-1.5 text-center text-sm font-extrabold uppercase leading-tight shadow-[3px_3px_0_0_#000] sm:-top-6" style={{ color: ink }}>
          “{line}”
          <span aria-hidden className="absolute -bottom-[9px] left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-black bg-white" />
        </p>
      )}
      <Image src={src(slug)} alt="" width={730} height={1100} sizes="(min-width: 640px) 224px, 160px" className="h-auto w-full pt-10 drop-shadow-[6px_6px_0_rgba(0,0,0,.4)]" />
    </div>
  );
}
