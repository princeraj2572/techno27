import {
  Award, BedDouble, Bus, ClipboardList, Code2, Hammer, Handshake, HeartPulse, IndianRupee,
  Mail, Megaphone, Mic, Package, Palette, Phone, ShieldCheck, Utensils, type LucideIcon,
} from "lucide-react";
import {
  DEPT_FLAVOR, POSTER_PALETTES, initials, type Department, type TeamMember,
} from "@/data/dummy";
import { blockHindi, display } from "@/components/indie";

const ICONS: Record<string, LucideIcon> = {
  megaphone: Megaphone, palette: Palette, clipboard: ClipboardList, bed: BedDouble, mic: Mic,
  utensils: Utensils, hammer: Hammer, bus: Bus, handshake: Handshake, code: Code2,
  rupee: IndianRupee, award: Award, shield: ShieldCheck, package: Package, heart: HeartPulse,
};

// The look is a street flex banner: sun rays, outlined lettering, round portraits, names on dark plates.
const PLATE = "#1b1464";
const POP = "#ffe100";
export const rays = (main: string, ray: string, at = "50% 62%") => ({ background: `repeating-conic-gradient(from 3deg at ${at}, ${main} 0 6deg, ${ray} 6deg 12deg)` });
// Outline made of shadows (em-based), so it also works on Devanagari, whose strokes overlap; then a solid drop.
export const outlined = (edge: string, w = 0.055, drop = "rgba(0,0,0,.35)") => ({
  textShadow: [...Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * w).toFixed(3)}em ${(Math.sin((i * Math.PI) / 8) * w).toFixed(3)}em 0 ${edge}`), `${w}em ${(w * 2.4).toFixed(3)}em 0 ${drop}`].join(","),
});

// Round portrait in a double ring: the real photo via member.photo, else initials.
function Photo({ person, ring, small = false }: { person: TeamMember; ring: string; small?: boolean }) {
  return (
    <div className="rounded-full transition-transform duration-200 group-hover/person:-translate-y-1" style={{ background: ring, padding: small ? 3 : 5 }}>
      <div className="rounded-full bg-white" style={{ padding: small ? 2 : 4 }}>
        <div className="relative aspect-square overflow-hidden rounded-full" style={{ background: PLATE }}>
          {person.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={person.photo} alt={person.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-top" />
          ) : (
            <span className={`absolute inset-0 flex items-center justify-center leading-none ${small ? "text-2xl" : "text-5xl"} ${display.className}`} style={{ color: POP }}>{initials(person.name)}</span>
          )}
        </div>
      </div>
    </div>
  );
}

function Contact({ person }: { person: TeamMember }) {
  return (
    <>
      <a href={`tel:${person.phone.replace(/\s/g, "")}`} className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[13px] font-bold tabular-nums hover:underline md:text-[15px]" style={{ color: POP }}>
        <Phone className="h-3.5 w-3.5 shrink-0" />{person.phone}
      </a>
      {person.email && (
        <a href={`mailto:${person.email}`} className="flex min-w-0 items-center justify-center gap-1.5 text-sm font-semibold hover:underline">
          <Mail className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{person.email}</span>
        </a>
      )}
    </>
  );
}

// Photo sizes for one card, sized to the desktop card (1150px wide, ~355px tall between the banner and the bottom line):
// the biggest conveners (up to 240px) that still leave the co-conveners at least 88px, with co-conveners
// at most 60% of a convener so the leads stay clearly bigger. Smaller screens shrink with the card.
function crewLayout(leads: number, crew: number) {
  const fits = (w: number, rows: number, text: number) => rows * (w + text) <= 355;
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
      const w = Math.min(cap, Math.floor((room - (c - 1) * 12) / c), Math.floor(355 / rows - 72));
      if (w > best.coW) best = { cols: c, coW: w };
    }
    if (best.coW >= 85 || leadW === 144) return { leadW, ...best, used };
  }
  return { leadW: 144, cols: crew, coW: 88, used: 0 }; // unreachable: the 144 step always returns
}

// Conveners side by side: big portrait with a name plate over its lower edge.
function Leads({ leads, ring, w }: { leads: [TeamMember, string][]; ring: string; w: number }) {
  return (
    // phones: two per row (one, centred, when alone); from md up: one row at the planned width
    <ul className={`grid w-full gap-x-4 gap-y-5 md:flex md:w-auto md:shrink-0 md:flex-nowrap md:justify-center md:gap-5 ${leads.length > 1 ? "grid-cols-2" : "justify-items-center"}`}>
      {leads.map(([person, role]) => (
        <li key={person.name + role} className={`group/person w-full md:w-[var(--w)] md:max-w-full ${leads.length > 1 ? "" : "max-w-[14rem]"}`} style={{ "--w": `${w}px` } as React.CSSProperties}>
          <Photo person={person} ring={ring} />
          <div className="relative -mt-6 px-2 py-2 text-center leading-tight text-white md:-mx-1" style={{ background: PLATE }}>
            <p className="text-[13px] font-semibold text-white/85">{role}</p>
            <p className="text-base font-bold leading-snug md:text-lg">{person.name}</p>
            <Contact person={person} />
          </div>
        </li>
      ))}
    </ul>
  );
}

// A department as one flex banner: title and slogan on top, the crew in the middle, the second slogan along the bottom.
export function DeptSection({ dept, index, total }: { dept: Department; index: number; total: number }) {
  const f = DEPT_FLAVOR[dept.name];
  const p = POSTER_PALETTES[index % POSTER_PALETTES.length];
  const Icon = ICONS[f.icon] ?? Megaphone;
  const leads = dept.people.filter(([, role]) => role === "Convener");
  const crew = dept.people.filter(([, role]) => role !== "Convener"); // co-conveners
  const { leadW, cols, coW } = crewLayout(leads.length, crew.length);

  return (
    <section data-dept="" className="relative overflow-clip" style={{ background: `color-mix(in srgb, ${p.main} 30%, #fff)` }}>
      <div data-dept-inner="" className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {/* section header */}
        <div data-dept-head="" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[#1b1464]">
          <span className="px-2.5 py-0.5 text-base font-bold tabular-nums" style={{ background: PLATE, color: POP }}>
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
          <h2 className="text-2xl font-bold leading-tight sm:text-3xl">{dept.name}</h2>
          <span className="ml-auto text-base font-semibold">{dept.people.length} people</span>
        </div>

        {/* on desktop DeptCalendar stacks these banners and lifts them; it draws the pole and ropes */}
        <div className="relative pt-4">
          <article className="cal-page group relative overflow-hidden border-[6px] border-white" style={{ ...rays(p.main, p.ray), color: p.ink, boxShadow: "0 10px 24px rgba(27,20,100,.28)" }}>
            <div data-dept-body="" className="relative flex flex-col md:min-h-[37rem]">
              {/* title and slogan */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-4 px-5 pb-4 pt-8 sm:px-8 md:flex-nowrap">
                <span className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-white sm:flex" style={{ background: PLATE, color: POP }}>
                  <Icon className="h-8 w-8" />
                </span>
                <div className="min-w-0">
                  <h3 className="flex flex-col-reverse">
                    <span className={`mt-1 text-lg uppercase leading-tight sm:text-xl ${display.className}`} style={{ color: p.ink }}>{f.title}</span>
                    <span lang="hi" className={`${f.hindi.join(" ").length > 16 ? "text-[2rem] md:text-[3.1rem]" : "text-[2.6rem] md:text-[4rem]"} leading-[1.2] ${blockHindi.className}`} style={{ color: p.title, ...outlined(p.edge) }}>{f.hindi.join(" ")}</span>
                  </h3>
                </div>
                <p className="-rotate-2 px-4 py-2 text-lg font-bold leading-snug md:ml-auto md:max-w-xs md:shrink-0 md:text-xl" style={{ background: p.chip, color: p.chipInk }}>“{f.caption}”</p>
              </div>

              <div className="relative flex flex-1 flex-col justify-center px-5 pb-6 sm:px-8">
                {!dept.people.length && <p className="px-4 py-3 text-center text-lg font-semibold text-white" style={{ background: PLATE }}>Student convenors of Junoon and Techno-aiMBiAtion.</p>}
                <div className="flex flex-col items-center gap-8 md:flex-row md:items-center md:justify-center md:gap-6">
                  {leads.length > 0 && <Leads leads={leads} ring={p.chip} w={leadW} />}
                  {crew.length > 0 && (
                    <div className="w-full min-w-0 md:w-[var(--cw)] md:max-w-full md:pl-6" style={{ "--cw": `calc(${cols * coW + (cols - 1) * 12}px + ${leads.length ? "1.5rem" : "0px"})` } as React.CSSProperties}>
                      <p className="mb-3 text-lg font-bold">Co-conveners</p>
                      <ul className="flex flex-wrap gap-x-3 gap-y-4">
                        {crew.map(([person]) => (
                          <li key={person.name} className="group/person w-[calc((100%-1.5rem)/3)] text-center md:w-[var(--li)]" style={{ "--li": `calc((100% - ${cols - 1} * 0.75rem) / ${cols})` } as React.CSSProperties}>
                            <Photo person={person} ring={p.chip} small />
                            <p className="mt-1.5 text-sm font-bold leading-tight">{person.name}</p>
                            <a href={`tel:${person.phone.replace(/\s/g, "")}`} className="mt-0.5 block whitespace-nowrap text-xs font-bold tabular-nums hover:underline">{person.phone}</a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {/* the department's second one-liner along the bottom */}
              <p className="px-5 py-3 text-center text-lg font-bold leading-snug md:text-xl" style={{ background: PLATE, color: POP }}>“{f.alt}”</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
