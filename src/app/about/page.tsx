import { Band, Marquee, PageShell, TicketCta, ACCENTS, CARD, display, serif } from "@/components/indie";
import { DesiWallpaper } from "@/components/indie/desi-wallpaper";
import { PUBLIC_EVENTS } from "@/features/events/data/public-events";
import { MILESTONES, TESTIMONIALS } from "@/data/dummy";
import { CountUp, Reveal, TestimonialSlider } from "@/components/indie/motion";

export const metadata = {
  title: "About | Techno-aiMBiAtion 2027",
  description: "The story of Techno-aiMBiAtion, the annual fest of O.P. Jindal University, Raigarh: from the first Technorollix in 2011 to the 16th edition in February 2027.",
};

// The About page as a printed festival programme ("Issue Nº 16"), told with photos from Techno-aiMBiAtion 2026.
const IMG = (name: string) => `/images/about/${name}.webp`;

const PILLARS = [
  { n: "01", icon: "💡", title: "Create", line: "Ideas become working things.", desc: "Ideathons, hackathons and design challenges. Bring a problem, leave with a prototype and a team that wants to keep building it.", img: IMG("create-coding-lab"), alt: "Students coding in a computer lab during a contest", caption: "Coding contest, 2026" },
  { n: "02", icon: "🤖", title: "Build", line: "For people who like to tinker.", desc: "Robotics arenas, tech labs and coding contests. Robo Soccer, Robo War and AeroDrift run all day.", img: IMG("build-robo-soccer"), alt: "Robots on the Robovation Robo Soccer arena", caption: "Robovation: Robo Soccer, 2026" },
  { n: "03", icon: "🎭", title: "Perform", line: "The cultural side of the fest.", desc: "Dance, music, fashion, art and food. Antaragni, Riwayat and Beat Battle take the stage.", img: IMG("perform-shiva-dance"), alt: "A dancer performing as Shiva on the main stage", caption: "Main stage, 2026" },
  { n: "04", icon: "🤝", title: "Connect", line: "Come for an event, stay for the people.", desc: "Meet students from other colleges, form teams, and end every day together at Junoon night.", img: IMG("connect-crowd"), alt: "Students cheering together at the barricade during a night show", caption: "Night show, 2026" },
];

// "2026 on camera": a planned 4x3 mosaic from md up (every cell filled); phones pack 2 columns densely.
const MOMENTS = [
  { img: IMG("junoon-confetti"), caption: "Night show: confetti for the headliner", span: "row-span-2", area: "md:col-start-1 md:row-start-1 md:row-span-2" },
  { img: IMG("group-dance"), caption: "Group dance under the lights", span: "col-span-2", area: "md:col-start-2 md:col-span-2 md:row-start-1" },
  { img: IMG("classical-dance"), caption: "Classical dance on the main stage", span: "row-span-2", area: "md:col-start-4 md:row-start-1 md:row-span-2" },
  { img: IMG("riwayat-fashion-show"), caption: "Riwayat, the fashion show", span: "", area: "md:col-start-2 md:row-start-2" },
  { img: IMG("robo-war"), caption: "Robo War at Robovation", span: "", area: "md:col-start-3 md:row-start-2" },
  { img: IMG("mud-race"), caption: "The mud-crawl race on the lawns", span: "col-span-2", area: "md:col-start-1 md:col-span-2 md:row-start-3" },
  { img: IMG("masterchef-prize"), caption: "MasterChef: a winner gets the prize", span: "", area: "md:col-start-3 md:row-start-3" },
  { img: IMG("junoon-singer"), caption: "Live on the night stage", span: "", area: "md:col-start-4 md:row-start-3" },
];

const FILM = ["junoon-confetti", "riwayat-fashion-show", "build-robo-soccer", "classical-dance", "group-dance", "perform-shiva-dance", "masterchef-prize", "connect-crowd", "junoon-singer", "story-dancers", "robo-war", "mud-race"].map(IMG);

const FAQ = [
  { q: "Who can participate?", a: "Everyone. OPJU students register with their university email and get free entry. Students from other colleges register as external participants." },
  { q: "What is a TRX27 ID?", a: "External participants get a unique TRX27 ID on registration. It identifies you at check-in and on your QR pass." },
  { q: "Can I join as a team?", a: "Yes. Many events are team events. Invite members from your dashboard and track who has accepted." },
  { q: "Is accommodation available?", a: "Yes. You can apply for accommodation from your dashboard after registering." },
];

export default function AboutPage() {
  const totalSub = PUBLIC_EVENTS.reduce((n, e) => n + e.subEvents.length, 0);
  const stats = [
    { to: 16, suffix: "", label: "Editions" },
    { to: PUBLIC_EVENTS.length, suffix: "", label: "Flagship events" },
    { to: totalSub, suffix: "+", label: "Competitions" },
    { to: 2000, suffix: "+", label: "Expected participants" },
  ];

  return (
    <PageShell>
      {/* ── COVER: the programme's front page ─────────────────────────── */}
      <section className="relative overflow-hidden border-b-4 border-black bg-[#1a0505] text-[#f5edd8]">
        <DesiWallpaper veil={0.82} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 pb-12 pt-14 sm:px-12 md:grid-cols-[1.1fr_1fr] md:pt-20">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rotate-[-4deg] border-[3px] border-[#f5c928] px-3 py-1 text-sm font-bold uppercase tracking-[0.3em] text-[#f5c928]">Issue Nº 16</span>
              <span className="text-xs font-bold uppercase tracking-[0.35em] text-[#f5edd8]/70">The official programme · 2027</span>
            </div>
            <h1 className={`mt-5 text-[clamp(64px,10vw,150px)] leading-[0.85] text-[#f5c928] ${serif.className}`} style={{ textShadow: "6px 6px 0 #5a0010" }}>
              About<br />the fest
            </h1>
            <p className="mt-5 max-w-md text-2xl font-bold uppercase leading-tight">More than a fest, a movement.</p>
            <p className="mt-3 max-w-md text-lg leading-snug text-[#f5edd8]/80">
              Sixteen editions of OPJU students building robots, writing code, dancing, cooking and singing, and three days in February when all of it happens at once.
            </p>
          </div>

          {/* magazine-cover collage */}
          <div className="relative mx-auto h-[26rem] w-full max-w-md sm:h-[30rem]">
            <img src={IMG("hero-pause-concert")} alt="PAUSE performing live in 2026" className="absolute right-0 top-0 h-[70%] w-[78%] rotate-2 border-4 border-black object-cover shadow-[8px_8px_0_0_#a1001a]" />
            <img src={IMG("perform-shiva-dance")} alt="A dancer performing as Shiva on the main stage" className="absolute bottom-0 left-0 h-[62%] w-[46%] -rotate-3 border-4 border-black object-cover shadow-[8px_8px_0_0_#f5c928]" />
            <img src={IMG("build-robo-soccer")} alt="Robo Soccer arena at Robovation" className="absolute bottom-6 right-4 h-[34%] w-[44%] rotate-6 border-4 border-black object-cover shadow-[6px_6px_0_0_#000]" />
            <span className={`absolute left-[38%] top-[44%] grid h-20 w-20 rotate-12 place-items-center rounded-full border-[3px] border-black bg-[#f5c928] text-center text-xs font-bold uppercase leading-tight text-black shadow-[4px_4px_0_0_#000] ${display.className}`}>
              Shot at<br />TRX&apos;26
            </span>
          </div>
        </div>

        {/* film strip of last year */}
        <div aria-hidden className="relative border-t-4 border-black bg-black py-3">
          <div className="pause-offscreen flex overflow-hidden">
            <div className="indie-marquee flex w-max gap-3" style={{ animationDuration: "60s" }}>
              {[...FILM, ...FILM].map((src, i) => (
                <img key={i} src={src} alt="" className="h-24 w-36 shrink-0 rounded-sm border-2 border-[#f5edd8]/80 object-cover sm:h-32 sm:w-48" />
              ))}
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0.5 h-1.5 opacity-50" style={{ background: "repeating-linear-gradient(90deg,#f5edd8 0 10px,transparent 10px 22px)" }} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0.5 h-1.5 opacity-50" style={{ background: "repeating-linear-gradient(90deg,#f5edd8 0 10px,transparent 10px 22px)" }} />
        </div>
      </section>

      {/* ── THE STORY: pull-quote + the journey as ticket stubs ───────── */}
      <Reveal><Band tone="crimson" mandala>
        <div className="grid items-center gap-10 md:grid-cols-[1fr_auto]">
          <blockquote>
            <p className="text-sm font-bold uppercase tracking-[0.35em] text-[#f5c928]">Chapter one · The story</p>
            <p className={`mt-4 text-[clamp(32px,4.6vw,60px)] leading-[1.02] text-[#f5edd8] ${serif.className}`}>
              Started in 2011 as a small techno-cultural fest. Now it&apos;s the week the whole campus waits for.
            </p>
            <p className="mt-5 max-w-2xl text-lg leading-snug text-[#f5edd8]/85">
              Run entirely by students: every department, from the website and registrations to stage, sound and hospitality, has a convener and a co-convener who make it happen.
            </p>
          </blockquote>
          <figure className="mx-auto w-60 rotate-3 border-2 border-black bg-[#f5edd8] p-2 pb-1 shadow-[8px_8px_0_0_rgba(0,0,0,0.5)] sm:w-72">
            <img src={IMG("story-team")} alt="Students in blazers on campus during the fest, 2026" loading="lazy" className="aspect-[4/5] w-full object-cover" />
            <figcaption className="py-1.5 text-center text-sm font-bold uppercase tracking-wider text-[#1a0505]">Fest day, 2026</figcaption>
          </figure>
        </div>

        {/* journey: a row of ticket stubs, one per year (scrolls sideways on small screens) */}
        <ol className="-mx-6 mt-12 flex snap-x gap-4 overflow-x-auto px-6 pb-4 sm:-mx-12 sm:px-12" aria-label="Our journey">
          {MILESTONES.map((m, i) => (
            <li key={m.year} className={`relative w-64 shrink-0 snap-start border-2 border-black bg-[#f5edd8] p-5 text-[#1a0505] shadow-[5px_5px_0_0_#000] ${i % 2 ? "rotate-1" : "-rotate-1"}`}>
              <span aria-hidden className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border-2 border-black bg-[#a1001a]" />
              <span aria-hidden className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border-2 border-black bg-[#a1001a]" />
              <p className={`text-4xl leading-none text-[#a1001a] ${display.className}`}>{m.year}</p>
              <p className="mt-2 border-t-2 border-dashed border-black/30 pt-2 text-lg font-bold uppercase leading-tight">{m.title}</p>
              <p className="mt-1 text-sm leading-snug text-black/70">{m.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs uppercase tracking-widest text-[#f5edd8]/60">Timeline details are placeholders until confirmed.</p>
      </Band></Reveal>

      {/* ── BY THE NUMBERS ────────────────────────────────────────────── */}
      <section className="border-y-4 border-black bg-[#f5c928] px-6 py-12 text-[#1a0505] sm:px-12">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-8 md:grid-cols-4">
          {stats.map((s, i) => (
            <div key={s.label} className={`text-center ${i ? "md:border-l-4 md:border-dashed md:border-black/30" : ""}`}>
              <p className={`whitespace-nowrap text-[clamp(30px,9vw,52px)] leading-none md:text-[clamp(36px,4.4vw,60px)] ${display.className}`}><CountUp to={s.to} suffix={s.suffix} /></p>
              <p className="mt-2 text-sm font-bold uppercase tracking-[0.2em] sm:text-base">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <Marquee className="bg-[#1a0505] text-[#f5c928] font-bold uppercase tracking-[0.3em] text-xs py-1.5" text="Tech ● Robotics ● Coding ● Design ● Music ● Fashion ● Art ● Food ● " speed={45} reverse />

      {/* ── FOUR WAYS IN: full-width zig-zag rows ─────────────────────── */}
      <section className="bg-[#f5edd8] text-[#1a0505]">
        <div className="mx-auto max-w-6xl px-6 pb-4 pt-14 sm:px-12">
          <p className="text-sm font-bold uppercase tracking-[0.35em] text-[#a1001a]">Chapter two</p>
          <h2 className={`mt-2 text-[clamp(44px,6vw,80px)] leading-[0.9] ${serif.className}`}>Four ways in</h2>
        </div>
        {PILLARS.map((p, i) => (
          <Reveal key={p.title}>
            <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-10 sm:px-12 md:grid-cols-2 md:gap-14">
              <figure className={`group relative ${i % 2 ? "md:order-2" : ""}`}>
                <div className={`overflow-hidden border-4 border-black shadow-[10px_10px_0_0_#a1001a] ${i % 2 ? "rotate-1" : "-rotate-1"}`}>
                  <img src={p.img} alt={p.alt} loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </div>
                <figcaption className="mt-3 text-xs font-bold uppercase tracking-[0.25em] text-black/60">{p.caption}</figcaption>
              </figure>
              <div>
                <div className="flex items-center gap-4">
                  <span className={`text-[88px] leading-none text-transparent ${display.className}`} style={{ WebkitTextStroke: "2px #a1001a" }}>{p.n}</span>
                  <span className={`grid h-14 w-14 place-items-center rounded-full border-2 border-black text-2xl shadow-[3px_3px_0_0_#000] ${ACCENTS[i]}`}>{p.icon}</span>
                </div>
                <h3 className={`mt-2 text-5xl uppercase leading-none ${display.className}`}>{p.title}</h3>
                <p className="mt-3 text-2xl font-bold leading-tight text-[#a1001a]">{p.line}</p>
                <p className="mt-3 max-w-md text-lg leading-snug text-black/75">{p.desc}</p>
              </div>
            </div>
            {i < PILLARS.length - 1 && <div aria-hidden className="mx-auto h-0 max-w-6xl border-t-2 border-dashed border-black/25" />}
          </Reveal>
        ))}
        <div className="h-10" />
      </section>

      {/* ── 2026 ON CAMERA: planned mosaic ────────────────────────────── */}
      <Reveal><Band tone="crimson" mandala>
        <div className="relative mb-10">
          <p aria-hidden className={`pointer-events-none absolute -top-8 right-0 select-none text-[clamp(96px,18vw,240px)] leading-none text-transparent ${serif.className}`} style={{ WebkitTextStroke: "2px rgba(245,201,40,.35)" }}>2026</p>
          <p className="relative text-sm font-bold uppercase tracking-[0.35em] text-[#f5c928]">Chapter three</p>
          <h2 className={`relative mt-2 text-[clamp(44px,7vw,88px)] leading-[0.9] text-[#f5c928] ${serif.className}`} style={{ textShadow: "4px 4px 0 #5a0010" }}>2026 on camera</h2>
          <p className="relative mt-3 text-xl font-bold uppercase text-[#f5edd8]">Three days. One campus. All of it on film.</p>
        </div>
        <div className="grid grid-flow-dense auto-rows-[10rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] md:grid-cols-4 md:grid-rows-[repeat(3,15rem)] md:gap-4">
          {MOMENTS.map((m) => (
            <figure key={m.caption} className={`group relative overflow-hidden rounded-md border-[3px] border-black shadow-[5px_5px_0_0_#000] ${m.span} ${m.area}`}>
              <img src={m.img} alt={m.caption} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent px-3 pb-2.5 pt-10 text-sm font-bold uppercase leading-tight tracking-wide text-white">
                <span className="mb-1 block w-fit bg-[#f5c928] px-1.5 text-[10px] tracking-[0.25em] text-black">2026</span>
                {m.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </Band></Reveal>

      {/* ── VOICES ────────────────────────────────────────────────────── */}
      <Reveal><Band tone="indigo" mandala>
        <p className="text-center text-sm font-bold uppercase tracking-[0.35em] text-[#f5c928]">Chapter four</p>
        <h2 className={`mt-2 mb-10 text-center text-4xl text-[#f5edd8] sm:text-5xl ${serif.className}`}>What people say</h2>
        <TestimonialSlider items={TESTIMONIALS} />
      </Band></Reveal>

      {/* ── GOOD TO KNOW: side heading + accordion ────────────────────── */}
      <Reveal><Band tone="indigo">
        <div className="grid gap-8 md:grid-cols-[18rem_1fr]">
          <div>
            <h2 className={`text-5xl leading-[0.95] text-[#f5c928] ${display.className}`}>Good to know</h2>
            <p className="mt-3 text-lg leading-snug text-[#f5edd8]/80">Still wondering about something? Ask the help desk from your dashboard after signing up.</p>
          </div>
          <div className={`${CARD} overflow-hidden rounded-xl divide-y-2 divide-dashed divide-black/30`}>
            {FAQ.map((f) => (
              <details key={f.q} className="group px-5 py-4 open:bg-[#f5c928]/25">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-xl font-bold uppercase tracking-wide">
                  {f.q}
                  <span className="text-2xl text-[#ff6a00] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-lg leading-snug text-[#1a0505]/75">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </Band></Reveal>

      <TicketCta title="Be part of Issue Nº 16" text="Register with your OPJU email to get free entry, or sign up as an external participant." href="/auth/signup" label="Create your account" />
    </PageShell>
  );
}
