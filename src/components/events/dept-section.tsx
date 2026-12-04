import {
  Award, BedDouble, Bus, ClipboardList, Code2, Hammer, Handshake, HeartPulse, IndianRupee,
  Mail, Megaphone, Mic, Package, Palette, Phone, ShieldCheck, Utensils, type LucideIcon,
} from "lucide-react";
import {
  DEPT_FLAVOR, POSTER_PALETTES, initials, type Department, type PosterPalette, type TeamMember,
} from "@/data/dummy";
import { patternStyle, type PatternKind } from "@/features/events/data/event-themes";
import { blockHindi, paper, serif } from "@/components/indie";

const ICONS: Record<string, LucideIcon> = {
  megaphone: Megaphone, palette: Palette, clipboard: ClipboardList, bed: BedDouble, mic: Mic,
  utensils: Utensils, hammer: Hammer, bus: Bus, handshake: Handshake, code: Code2,
  rupee: IndianRupee, award: Award, shield: ShieldCheck, package: Package, heart: HeartPulse,
};

// Light section backgrounds + a faint pattern, cycled so neighbouring sections differ.
const SECTION_BG = ["#ffe9b8", "#f6dfc6", "#ffd9a6"];
const SECTION_PATTERN: PatternKind[] = ["dots", "diamonds", "waves", "leaves", "arches"];

const Rosette = ({ color, className }: { color: string; className: string }) => (
  <svg viewBox="0 0 24 24" className={`absolute h-5 w-5 ${className}`} fill={color} aria-hidden>
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="12" cy="6.5" rx="3.4" ry="5.2" transform={`rotate(${a} 12 12)`} />)}
    <circle cx="12" cy="12" r="2.6" fill="#1a0f08" opacity="0.55" />
  </svg>
);

// Photo: the real one via member.photo, else initials on a pattern.
function Photo({ person, p, small = false }: { person: TeamMember; p: PosterPalette; small?: boolean }) {
  return (
    <div className="border-2 border-black bg-[#fdebc0] p-1.5 shadow-[4px_4px_0_0_#000] transition-transform duration-200 group-hover/person:-translate-y-1 group-hover/person:rotate-[0.8deg]">
      <div className="relative aspect-[4/5] overflow-hidden border-2 border-black" style={{ background: `linear-gradient(160deg, ${p.accent}, ${p.main})` }}>
        {person.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={person.photo} alt={person.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <>
            <div aria-hidden className="absolute inset-0 opacity-25" style={patternStyle("diamonds", "#ffffff")} />
            <div className="absolute inset-3 flex items-center justify-center border-2 border-dashed border-white/60">
              <span className={`${small ? "text-3xl" : "text-6xl"} leading-none text-white [text-shadow:2px_2px_0_rgba(0,0,0,0.3)] ${serif.className}`}>{initials(person.name)}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Contact({ person, p }: { person: TeamMember; p: PosterPalette }) {
  return (
    <>
      <a href={`tel:${person.phone.replace(/\s/g, "")}`} className="flex items-center gap-1.5 text-[13px] font-semibold tabular-nums hover:underline md:text-[15px]">
        <Phone className="h-3.5 w-3.5 shrink-0" style={{ color: p.line }} />{person.phone}
      </a>
      {person.email && (
        <a href={`mailto:${person.email}`} className="flex min-w-0 items-center gap-1.5 text-sm font-semibold hover:underline">
          <Mail className="h-3.5 w-3.5 shrink-0" style={{ color: p.line }} /><span className="truncate">{person.email}</span>
        </a>
      )}
    </>
  );
}

// Photo sizes for one card, sized to the desktop card (1150px wide, ~355px tall between the banner and the bottom line):
// the biggest conveners (up to 240px) that still leave the co-conveners at least 88px, with co-conveners
// at most 60% of a convener so the leads stay clearly bigger. Smaller screens shrink with the card.
function crewLayout(leads: number, crew: number) {
  const fits = (w: number, rows: number, text: number) => rows * (w * 1.25 + text) <= 355;
  for (const leadW of [240, 200, 176, 160, 144]) {
    if (leads && !fits(leadW, 1, 90)) continue;
    const used = leads ? leads * leadW + (leads - 1) * 20 + 48 : 0;
    if (!crew) return { leadW, cols: 0, coW: 0, used };
    const cap = Math.round(leadW * 0.6), room = 1150 - used - 16; // a little slack for rounding
    let best = { cols: 0, coW: 0 };
    // beside three or more conveners, a few co-conveners read best two to a row (2 + 1, 2 + 2)
    const maxCols = leads >= 3 && crew <= 4 ? 2 : crew;
    for (let c = 1; c <= maxCols; c++) {
      const rows = Math.ceil(crew / c);
      // as wide as the column allows, but no taller than the rows can be
      const w = Math.min(cap, Math.floor((room - (c - 1) * 12) / c), Math.floor((355 / rows - 60) / 1.25));
      if (w > best.coW) best = { cols: c, coW: w };
    }
    if (best.coW >= 85 || leadW === 144) return { leadW, ...best, used };
  }
  return { leadW: 144, cols: crew, coW: 88, used: 0 }; // unreachable: the 144 step always returns
}

// Conveners side by side: big photo, then role, name and phone underneath.
function Leads({ leads, p, w }: { leads: [TeamMember, string][]; p: PosterPalette; w: number }) {
  return (
    // phones: two per row (one, centred, when alone); from md up: one row at the planned width
    <ul className={`grid w-full gap-x-4 gap-y-5 md:flex md:w-auto md:shrink-0 md:flex-nowrap md:justify-center md:gap-5 ${leads.length > 1 ? "grid-cols-2" : "justify-items-center"}`}>
      {leads.map(([person, role]) => (
        <li key={person.name + role} className={`group/person w-full md:w-[var(--w)] md:max-w-full ${leads.length > 1 ? "" : "max-w-[14rem]"}`} style={{ "--w": `${w}px` } as React.CSSProperties}>
          <Photo person={person} p={p} />
          <div className="mt-2.5 space-y-0.5 leading-tight">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.line }}>{role}</p>
            <p className="text-base font-bold leading-snug md:text-xl">{person.name}</p>
            <Contact person={person} p={p} />
          </div>
        </li>
      ))}
    </ul>
  );
}

// A department as a full-width section holding a horizontal poster card:
// title panel on the left, the crew (2-3 people with photos + contact details) on the right.
export function DeptSection({ dept, index, total }: { dept: Department; index: number; total: number }) {
  const f = DEPT_FLAVOR[dept.name];
  const p = POSTER_PALETTES[index % POSTER_PALETTES.length];
  const Icon = ICONS[f.icon] ?? Megaphone;
  const leads = dept.people.filter(([, role]) => role === "Convener");
  const crew = dept.people.filter(([, role]) => role !== "Convener"); // co-conveners
  const { leadW, cols, coW } = crewLayout(leads.length, crew.length);

  return (
    <section
      data-dept=""
      className="relative overflow-clip"
      style={{ background: `linear-gradient(180deg, ${SECTION_BG[index % SECTION_BG.length]}, #fff3d6)` }}
    >
      <div aria-hidden data-dept-bg="" className="absolute inset-0 opacity-[0.16]" style={patternStyle(SECTION_PATTERN[index % SECTION_PATTERN.length], p.main)} />

      <div data-dept-inner="" className="relative mx-auto max-w-7xl px-6 py-12">
        {/* section header */}
        <div data-dept-head="" className="mb-6 flex flex-wrap items-center gap-3 text-[#1a0f08]">
          <span className="border-2 border-black bg-[#f5c928] px-2.5 py-0.5 text-sm font-bold tracking-[0.2em] shadow-[2px_2px_0_0_#000]">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
          <h2 className={`text-2xl sm:text-3xl ${serif.className}`}>{dept.name}</h2>
          <span className="ml-auto text-xs font-bold uppercase tracking-[0.3em] opacity-60">{dept.people.length} people</span>
        </div>

        {/* calendar page: spiral rings on top (on desktop DeptCalendar stacks these and flips them) */}
        <div className="relative pt-4">
          <div aria-hidden data-dept-rings="" className="absolute inset-x-6 top-0 z-20 flex justify-around">
            {Array.from({ length: 12 }, (_, k) => (
              <span key={k} className={`relative h-8 w-3 rounded-full border-[3px] border-[#2b2b2b] bg-gradient-to-r from-[#9a9a9a] via-[#f2f2f2] to-[#8a8a8a] shadow-[1px_2px_0_rgba(0,0,0,.35)] ${k >= 6 ? "hidden sm:block" : ""}`} />
            ))}
          </div>
        <article className="cal-page group relative border-2 border-black p-2.5 pt-6 shadow-[8px_8px_0_0_#000]" style={{ background: p.main, color: p.ink }}>
          {/* punched holes the rings go through */}
          <div aria-hidden data-dept-holes="" className="absolute inset-x-6 top-2 flex justify-around">
            {Array.from({ length: 12 }, (_, k) => (
              <span key={k} className={`h-2.5 w-3 rounded-full bg-[#1a0f08] ${k >= 6 ? "hidden sm:block" : ""}`} />
            ))}
          </div>
          <div data-dept-body="" className="relative flex flex-col overflow-hidden p-5 sm:p-7 md:min-h-[35.75rem]" style={{ border: `2px solid ${p.line}` }}>
            {[["left-1.5 top-1.5"], ["right-1.5 top-1.5"], ["left-1.5 bottom-1.5"], ["right-1.5 bottom-1.5"]].map(([pos]) => (
              <Rosette key={pos} color={p.line} className={`z-10 ${pos}`} />
            ))}

            {/* title banner in the department's accent colour, curved bottom edge (the old left panel's look) */}
            <div className="-mx-5 -mt-5 sm:-mx-7 sm:-mt-7">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-6 pb-8 pt-6 sm:px-8" style={{ background: p.accent, borderRadius: "18px 18px 0 0" }}>
                <span className="flex h-12 w-12 shrink-0 md:h-14 md:w-14 items-center justify-center rounded-full border-[3px] border-black bg-white shadow-[3px_3px_0_0_#000] transition-transform group-hover:rotate-6 group-hover:scale-110">
                  <Icon className="h-7 w-7" style={{ color: p.main }} />
                </span>
                <div className="min-w-0">
                  <h3 className={`${f.title.length > 24 ? "text-2xl md:text-3xl" : "text-3xl md:text-4xl"} uppercase leading-[0.95] tracking-wide [word-spacing:0.3em] ${serif.className}`} style={{ color: p.bannerInk, textShadow: `3px 3px 0 ${p.bannerShadow}` }}>{f.title}</h3>
                  <p className={`mt-1 text-lg leading-tight md:text-xl ${blockHindi.className}`} style={{ color: p.bannerInk }}>{f.hindi.join(" ")}</p>
                </div>
                <p className={`basis-full text-left text-base italic leading-snug md:ml-auto md:max-w-sm md:basis-auto md:text-right ${paper.className}`} style={{ color: p.bannerInk }}>“{f.caption}”</p>
              </div>
              <div aria-hidden className="relative z-[1] -mt-7 h-8" style={{ background: p.main, borderRadius: "50% 50% 0 0 / 100% 100% 0 0" }} />
            </div>

            <div className="relative flex flex-1 flex-col justify-center">
              {!dept.people.length && <p className="text-center text-lg font-semibold">Student convenors of Junoon and Techno-aiMBiAtion.</p>}
              <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:justify-center">
                {leads.length > 0 && <Leads leads={leads} p={p} w={leadW} />}
                {crew.length > 0 && (
                  <div className={`w-full min-w-0 md:w-[var(--cw)] md:max-w-full ${leads.length ? "md:border-l-2 md:border-dashed md:pl-6" : ""}`} style={{ borderColor: `${p.line}99`, "--cw": `calc(${cols * coW + (cols - 1) * 12}px + ${leads.length ? "1.5rem + 2px" : "0px"})` } as React.CSSProperties}>
                    <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.35em]" style={{ color: p.line }}>Co-conveners</p>
                    <ul className="flex flex-wrap gap-x-3 gap-y-4">
                      {crew.map(([person]) => (
                        <li key={person.name} className="group/person w-[calc((100%-1.5rem)/3)] md:w-[var(--li)]" style={{ "--li": `calc((100% - ${cols - 1} * 0.75rem) / ${cols})` } as React.CSSProperties}>
                          <Photo person={person} p={p} small />
                          <p className="mt-2 text-[13px] font-bold leading-tight md:text-sm">{person.name}</p>
                          <a href={`tel:${person.phone.replace(/\s/g, "")}`} className="mt-0.5 block text-[11px] font-semibold tabular-nums hover:underline md:text-xs">{person.phone}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* the department's second one-liner, centred at the bottom */}
            <p className={`mx-auto mt-4 max-w-2xl text-center text-base font-semibold italic leading-snug md:text-lg ${paper.className}`} style={{ color: p.line }}>“{f.alt}”</p>
          </div>
        </article>
        </div>
      </div>
    </section>
  );
}
