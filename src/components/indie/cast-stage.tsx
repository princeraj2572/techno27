import Image from "next/image";

// "Starring…" — the whole desi cast lined up on a truck-art stage above the footer of every public page,
// with a ticker of (original) filmy dialogues. Decorative; images are lazy and small.
const CAST = [
  { name: "aunty", w: 723 }, { name: "uncle", w: 718 }, { name: "dancer", w: 618 }, { name: "robot", w: 676 },
  { name: "nani", w: 718 }, { name: "singer", w: 733 }, { name: "chef", w: 702 }, { name: "saas", w: 730 }, { name: "thug", w: 682 },
] as const;

const DIALOGUES = [
  "Kahani mein twist abhi baaki hai — fest toh shuru hi hua hai",
  "Ek chai, teen din, sau competitions",
  "Register nahi kiya? Itna bada sadma!",
  "Robots, ramp aur rasgulle — sab ek hi campus pe",
  "Aaj raat Junoon hai, neend kal aayegi",
  "Naani bhi bolti hain — late mat karna",
];

export function CastStage({ titleClass = "" }: { titleClass?: string }) {
  return (
    <section aria-label="Starring the cast of Techno-aiMBiAtion '27" className="relative overflow-hidden bg-[#1b0f4a] pt-10">
      <div aria-hidden className="absolute inset-0 opacity-25" style={{ backgroundImage: "url(/images/home/desi-wallpaper.webp)", backgroundSize: "420px 420px" }} />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#1b0f4a] via-[#1b0f4a]/70 to-transparent" />

      <div className="relative mx-auto max-w-6xl px-6 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.5em] text-[#f5c928]">Techno-aiMBiAtion &apos;27 presents</p>
        <p className={`mt-1 text-4xl uppercase leading-none text-[#f5edd8] sm:text-6xl ${titleClass}`} style={{ textShadow: "4px 4px 0 #a1001a" }}>Starring… you</p>
        <p className="mt-2 text-sm font-bold uppercase tracking-[0.3em] text-[#f5edd8]/70">and a cast of thousands · 16–18 Feb 2027</p>
      </div>

      {/* the line-up: overlapping cut-outs standing on the stage edge */}
      <div aria-hidden className="relative mx-auto mt-6 flex max-w-7xl items-end justify-center px-2">
        {CAST.map((c, i) => (
          <div key={c.name} className={`cast-member -mx-[2.2%] w-[19%] sm:w-[15%] ${i > 4 ? "hidden sm:block" : ""}`} style={{ ["--i" as string]: i, zIndex: 10 - Math.abs(4 - i) }}>
            <Image src={`/images/home/side-${c.name}.webp`} alt="" width={c.w} height={1100} sizes="(min-width: 640px) 16vw, 20vw" className="h-auto w-full drop-shadow-[4px_4px_0_rgba(0,0,0,.45)]" />
          </div>
        ))}
      </div>

      {/* stage edge: truck-art border */}
      <div aria-hidden className="relative h-10 border-y-2 border-black sm:h-12" style={{ backgroundImage: "url(/images/home/truck-border.webp)", backgroundSize: "auto 100%", backgroundRepeat: "repeat-x" }} />

      {/* dialogue ticker */}
      <div className="relative overflow-hidden bg-[#f5c928] py-2 text-[#1c1812]">
        <div className="pause-offscreen indie-marquee flex w-max whitespace-nowrap text-base font-extrabold uppercase tracking-wider hover:[animation-play-state:paused]" style={{ animationDuration: "55s" }}>
          {[0, 1].map((n) => (
            <span key={n} aria-hidden={n === 1} className="pr-8">{DIALOGUES.map((d) => `“${d}” ✦ `).join("")}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
