import Image from "next/image";

// Tall desi character cut-outs standing in the side margins of a landing-page band.
// Decorative only: behind the content (pass it as a Band overlay), wide screens only (the 1024px content column
// leaves no room below ~1360px), drifting slightly with scroll via .sd-drift-slow (off with reduced motion).
const CAST = {
  aunty: { w: 723, h: 1100 }, chef: { w: 702, h: 1100 }, dancer: { w: 618, h: 1100 }, nani: { w: 718, h: 1100 },
  robot: { w: 676, h: 1100 }, saas: { w: 730, h: 1100 }, singer: { w: 733, h: 1100 }, thug: { w: 682, h: 1100 }, uncle: { w: 718, h: 1100 },
} as const;
export type CastName = keyof typeof CAST;

// width = the side margin beside the 1024px column, capped so a character never gets huge
const SIZE = "w-[min(320px,calc((100vw-1024px)/2+24px))]";
// nani (dadi) stays at the original, smaller size
const SMALL = "w-[min(240px,calc((100vw-1024px)/2-16px))]";
const size = (c: CastName) => (c === "nani" ? SMALL : SIZE);

export function SideCast({ left, right }: { left?: CastName; right?: CastName }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden min-[1360px]:block">
      {left && (
        <div className={`sd-drift-slow absolute bottom-0 left-2 ${size(left)}`}>
          <Image src={`/images/home/side-${left}.webp`} alt="" width={CAST[left].w} height={CAST[left].h} sizes="320px" className="h-auto w-full drop-shadow-[6px_6px_0_rgba(0,0,0,.35)]" />
        </div>
      )}
      {right && (
        <div className={`sd-drift-slow absolute bottom-0 right-2 ${size(right)}`}>
          <Image src={`/images/home/side-${right}.webp`} alt="" width={CAST[right].w} height={CAST[right].h} sizes="320px" className="h-auto w-full -scale-x-100 drop-shadow-[-6px_6px_0_rgba(0,0,0,.35)]" />
        </div>
      )}
    </div>
  );
}
