import Image from "next/image";
import Link from "next/link";
import { Albert_Sans, Bodoni_Moda } from "next/font/google";
import { PageShell, devanagari } from "@/components/indie";
import { JUNOON_NIGHTS } from "@/data/dummy";

const CONVENERS = [
  { name: "Ansh Sharma", src: "/images/team/cut/ansh-sharma.webp" },
  { name: "Tarun Panda", src: "/images/team/cut/tarun-panda.webp" },
];

const NIGHT = JUNOON_NIGHTS[0];

export const metadata = {
  title: "Junoon '27: guess who | Techno-aiMBiAtion 2027",
  description: `A celebrity artist plays Junoon '27 on ${NIGHT.date}, ${NIGHT.time}, at the ${NIGHT.venue}, OPJU Raigarh. The name is still a secret.`,
};

const ballad = Bodoni_Moda({ weight: ["500"], style: ["italic"], subsets: ["latin"] });
const sans = Albert_Sans({ weight: ["400", "600"], subsets: ["latin"] });

const PAST = [
  { src: "/images/gallery/rishi-singh-crowd.jpg", who: "Rishi Singh", year: "2026" },
  { src: "/images/gallery/vaibhav-gupta.jpg", who: "Vaibhav Gupta", year: "2025" },
  { src: "/images/gallery/celebrity-night-2024.jpg", who: "Pawandeep and Arunita", year: "2024" },
];

// The opening runs once: dark stage, violet light, then a figure steps into it while "Junoon '27" is written.
// The front light never comes up. Keyframes only hold the "from" state, so reduced motion shows the finished picture.
const CSS = `
  .jn-page { --out: cubic-bezier(0.23, 1, 0.32, 1); --in-out: cubic-bezier(0.77, 0, 0.175, 1); }
  .jn-push { transform-origin: 72% 30%; animation: jn-push 3.6s var(--out) both; }
  @keyframes jn-push { from { transform: scale(1.09); } }
  .jn-dark { opacity: 0; animation: jn-dark 1.8s ease .2s backwards; }
  @keyframes jn-dark { from { opacity: 1; } }
  .jn-figure { animation: jn-figure 2s var(--out) .9s backwards; }
  @keyframes jn-figure { from { opacity: 0; transform: translateX(5%); } }
  .jn-write { display: block; clip-path: inset(-30% -12% -40% -6%); animation: jn-write 1.3s var(--in-out) both; }
  @keyframes jn-write { from { clip-path: inset(-30% 106% -40% -6%); } }
  .jn-in { animation: jn-in .8s var(--out) both; }
  @keyframes jn-in { from { opacity: 0; transform: translateY(14px); } }
  /* soft light cones hung from the top of the stage */
  .jn-beam { position: absolute; top: -12%; width: 90vh; height: 125%; margin-left: -45vh; transform-origin: 50% 0; mix-blend-mode: screen;
    background: conic-gradient(from 168deg at 50% 0, transparent, var(--c) 12deg, transparent 24deg);
    -webkit-mask-image: linear-gradient(#000, transparent 88%); mask-image: linear-gradient(#000, transparent 88%);
    rotate: var(--r); animation: jn-in-beam 1.6s ease var(--d) backwards, jn-drift var(--t) ease-in-out infinite alternate; }
  @keyframes jn-in-beam { from { opacity: 0; } }
  @keyframes jn-drift { from { transform: rotate(-5deg); } to { transform: rotate(5deg); } }
  /* the conveners: two spotlights swing in and land on them as the section scrolls into view */
  .jn-crew { view-timeline: --jn-crew; }
  .jn-spot { animation: none; }
  @keyframes jn-spot { from { opacity: 0; transform: rotate(var(--from)); } }
  @supports (animation-timeline: view()) { .jn-spot { animation: jn-spot linear both; animation-timeline: --jn-crew; animation-range: entry 15% cover 45%; } }
  /* pointing at one convener gives them the light: their rays turn and glow, the other one dims */
  @property --turn { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
  .jn-card { transition: opacity .3s ease; }
  .jn-frame { box-shadow: 0 0 64px rgba(165,38,184,.7); transition: box-shadow .3s ease; }
  .jn-rays { background: repeating-conic-gradient(from calc(5deg + var(--turn)) at 50% 78%, #a526b8 0 10deg, #7d1c94 10deg 20deg); transition: --turn .7s var(--out); }
  @media (hover: hover) and (pointer: fine) {
    .jn-crew:has(.jn-card:hover) .jn-card:not(:hover) { opacity: .4; }
    .jn-card:hover .jn-frame { box-shadow: 0 0 96px 8px rgba(243,130,255,.75); }
    .jn-card:hover .jn-rays { --turn: 40deg; }
    .jn-card:hover .ct-person { transform: scale(1.05); }
  }
  .jn-page a:focus-visible { outline: 3px solid #fff; outline-offset: 4px; }
  @media (prefers-reduced-motion: reduce) { .jn-push, .jn-dark, .jn-figure, .jn-write, .jn-in, .jn-beam, .jn-spot { animation: none; } .jn-rays { transition: none; } .jn-card:hover .jn-rays { --turn: 0deg; } }
`;

// [left, colour, resting angle, fade-in delay, drift time]
const BEAMS: [string, string, string, string, string][] = [
  ["12%", "rgba(190,90,255,.55)", "-14deg", ".5s", "11s"],
  ["44%", "rgba(255,120,235,.42)", "9deg", ".8s", "14s"],
  ["74%", "rgba(225,150,255,.6)", "2deg", "1.1s", "12s"],
];
const delay = (s: number) => ({ animationDelay: `${s}s` });

// Both layers share this box, so the figure stands in the right place on the stage.
const STAGE = "object-cover object-[94%_0%] lg:object-right-top";

export default function JunoonPage() {
  return (
    <PageShell>
      <style>{CSS}</style>
      <div className={`jn-page ${sans.className}`}>
        {/* ---------- Someone is on stage ---------- */}
        <section className="relative isolate overflow-hidden bg-[#1c0638] text-white lg:flex lg:min-h-[min(calc(100svh-4rem),60rem)] lg:items-end">
          <div className="relative h-[118vw] max-h-[44rem] w-full overflow-hidden lg:absolute lg:inset-0 lg:h-auto lg:max-h-none">
            <div className="jn-push absolute inset-0">
              <Image src="/images/junoon/teaser-stage.webp" alt="" fill priority sizes="(min-width: 1024px) 100vw, 220vw" className={STAGE} />
            </div>
            <div aria-hidden className="absolute inset-0">
              {BEAMS.map(([left, c, r, d, t]) => (
                <span key={left} className="jn-beam" style={{ left, ["--c" as string]: c, ["--r" as string]: r, ["--d" as string]: d, ["--t" as string]: t }} />
              ))}
            </div>
            <div aria-hidden className="jn-dark absolute inset-0 bg-[#0b0218]" />
            <div className="jn-push absolute inset-0">
              <Image src="/images/junoon/teaser-figure.webp" alt="The dark outline of a singer holding up a microphone against violet stage light" fill priority sizes="(min-width: 1024px) 100vw, 220vw" className={`jn-figure ${STAGE}`} />
            </div>
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent_62%,#1c0638_98%)]" />
          </div>
          <div className="relative mx-auto -mt-[34vw] w-full max-w-[90rem] px-5 pb-12 sm:px-8 lg:mt-0 lg:px-14 lg:pb-14">
            <h1 className={`text-[25vw] leading-[0.88] tracking-[-0.02em] lg:text-[min(15vw,15.5rem,27svh)] ${ballad.className}`}>
              <span className="jn-write" style={delay(1.2)}>Junoon </span>
              <span className="jn-write text-[#f3a6ff]" style={delay(1.6)}>&apos;27</span>
            </h1>
            <p style={delay(2)} className={`jn-in mt-6 text-4xl leading-tight sm:text-5xl lg:mt-8 ${ballad.className}`}>Who is holding the mic?</p>
            <p style={delay(2.1)} className="jn-in mt-4 text-lg leading-snug sm:text-2xl">
              Live at the {NIGHT.venue}, OPJU Raigarh
              <br />
              <span className="font-semibold">Thursday 18 February 2027, {NIGHT.time}</span>
            </p>
            <Link href="/auth/signup" style={delay(2.2)} className="jn-in mt-7 inline-block rounded-full bg-white px-8 py-3.5 text-lg font-semibold text-[#1c0638] transition-colors hover:bg-[#f3c6ff]">
              Register for the fest
            </Link>
          </div>
        </section>

        {/* ---------- The secret ---------- */}
        <section className="bg-[linear-gradient(to_bottom,#1c0638_0%,#9db4da_28%,#9db4da_72%,#2c0a55_100%)] py-24 text-[#1c0638] sm:py-32">
          <div className="mx-auto grid max-w-[90rem] gap-8 px-5 sm:px-8 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)] lg:items-end lg:gap-16 lg:px-14">
            <h2 className={`text-5xl leading-[1.02] sm:text-8xl ${ballad.className}`}>We know. You don&apos;t. Not yet.</h2>
            <p className="max-w-xl text-xl leading-relaxed">
              One artist closes Techno-aiMBiAtion this year. The name stays secret until the reveal, and this page will have it. Until then, all you get is the outline.
            </p>
          </div>
        </section>

        {/* ---------- Junoon + the evening + earlier nights (our own photos) ---------- */}
        <section className="bg-[#2c0a55] bg-[linear-gradient(to_bottom,#2c0a55_0%,transparent_14%,transparent_82%,#1c0638_100%),radial-gradient(70%_45%_at_90%_12%,#a526b8_0%,transparent_100%),radial-gradient(70%_50%_at_0%_45%,#5a1391_0%,transparent_100%)] py-16 text-white sm:py-24">
          <div className="mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-14">
            <h2 className="flex flex-wrap items-end gap-x-[4vw] gap-y-2">
              <span className={`text-[25vw] leading-[0.85] tracking-[-0.02em] lg:text-[min(21vw,22rem)] ${ballad.className}`}>Junoon</span>
              <span lang="hi" className={`text-[13vw] leading-[1.1] text-[#f3a6ff] lg:text-[min(10vw,10.5rem)] ${devanagari.className}`}>जुनून</span>
            </h2>
            <p className="mt-8 max-w-4xl text-2xl font-semibold leading-snug sm:text-4xl">It means passion. It is the celebrity night of Techno-aiMBiAtion, when the competitions are over and the whole campus meets at one stage.</p>
            <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
              <figure>
                <Image src="/images/gallery/junoon-2025.jpg" alt="The Junoon 2025 main stage with the Junoon sign lit above a crowd with raised hands" width={900} height={1200} sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-square w-full object-cover object-bottom" />
                <figcaption className="mt-3 text-xl">The Junoon stage, 2025</figcaption>
              </figure>
              <div>
                <h3 className={`text-4xl leading-none sm:text-5xl ${ballad.className}`}>The evening of 18 February</h3>
                <p className="mt-5 max-w-xl text-xl leading-relaxed">This year Junoon closes the fest: three days of events, the prizes, then the concert.</p>
                <ol className="mt-7 space-y-5">
                  <li className="grid grid-cols-[6.5rem_1fr] text-xl leading-snug">
                    <span className="font-semibold">6:30 PM</span>
                    <span><b className="font-semibold">Valedictory function and prize distribution</b><br /><span className="text-white/80">OAT / MP Hall</span></span>
                  </li>
                  <li className="grid grid-cols-[6.5rem_1fr] text-xl leading-snug">
                    <span className="font-semibold">{NIGHT.time}</span>
                    <span><b className="font-semibold">Celebrity night, artist to be revealed</b><br /><span className="text-white/80">{NIGHT.venue}</span></span>
                  </li>
                </ol>
                <Link href="/schedule" className="mt-7 inline-block text-lg font-semibold underline underline-offset-4">See the full schedule</Link>
              </div>
            </div>
            <h3 className={`mt-20 text-4xl leading-none sm:text-5xl ${ballad.className}`}>Who played Junoon before</h3>
            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              {PAST.map((p) => (
                <figure key={p.year}>
                  <Image src={p.src} alt={`${p.who} at Junoon ${p.year}`} width={900} height={1200} sizes="(min-width: 640px) 33vw, 100vw" className="aspect-[4/5] w-full object-cover" />
                  <figcaption className="mt-3 text-xl">{p.who}, {p.year}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Conveners ---------- */}
        <section className="jn-crew relative isolate overflow-clip bg-[#1c0638] bg-[radial-gradient(38%_34%_at_27%_72%,rgba(165,38,184,.5),transparent),radial-gradient(38%_34%_at_73%_72%,rgba(165,38,184,.5),transparent),linear-gradient(to_bottom,#1c0638,#1b0f4a)] pb-14 pt-12 text-white sm:pb-20 sm:pt-14">
          <div className="mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-14">
            <div className="[container-type:inline-size]">
              <h2 className={`whitespace-nowrap text-[9cqw] leading-none tracking-[-0.01em] ${ballad.className}`}>The two behind the night</h2>
            </div>
            <div className="relative z-10 mt-10 grid grid-cols-2 justify-items-center gap-5 sm:mt-20 sm:gap-10">
              {CONVENERS.map((c, i) => (
                <figure key={c.name} className="jn-card w-full max-w-[24rem] [container-type:inline-size]">
                  {/* same cut-out in a sunburst as the contact page (.ct-* in globals.css), in Junoon's colours */}
                  <div className="jn-frame border-[6px] border-double border-[#f3a6ff]">
                    <div className="ct-star jn-rays relative aspect-square">
                      <div className="ct-rise absolute inset-x-0 bottom-0" style={{ "--i": i } as React.CSSProperties}>
                        <Image src={c.src} alt={c.name} width={570} height={732} sizes="(min-width: 900px) 24rem, 46vw" className="ct-person h-auto w-full" />
                      </div>
                    </div>
                  </div>
                  <figcaption>
                    {/* sized by the card, so a name runs its full width */}
                    <h3 className={`mt-[6cqw] whitespace-nowrap text-[17cqw] leading-[0.95] tracking-[-0.02em] ${ballad.className}`}>{c.name}</h3>
                    <p className="mt-2 text-[clamp(0.875rem,9.4cqw,1.5rem)] font-semibold leading-snug text-[#f3a6ff]">Convener, Junoon &apos;27</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
          <div aria-hidden className="absolute inset-y-0 left-1/2 w-full max-w-[90rem] -translate-x-1/2">
            <span className="jn-beam jn-spot" style={{ left: "9%", "--c": "rgba(225,150,255,.6)", "--r": "-14deg", "--from": "34deg" } as React.CSSProperties} />
            <span className="jn-beam jn-spot" style={{ left: "91%", "--c": "rgba(255,120,235,.55)", "--r": "14deg", "--from": "-34deg" } as React.CSSProperties} />
          </div>
        </section>
      </div>
    </PageShell>
  );
}
