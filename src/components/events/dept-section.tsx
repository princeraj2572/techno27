import Image from "next/image";
import { Rozha_One } from "next/font/google";
import { Phone } from "lucide-react";
import { DEPT_FLAVOR, POSTER_PALETTES, initials, type Department, type TeamMember } from "@/data/dummy";

// Old Hindi film-title lettering; one face covers Devanagari and Latin.
export const film = Rozha_One({ weight: "400", subsets: ["devanagari", "latin"] });

// The site's desi collage as a one-colour print (dark ink on transparent), so it takes any ground colour.
export const PRINT = { backgroundImage: "url(/images/home/desi-print.webp)", backgroundSize: "560px 560px" };

// Who or what stands beside each department's closing line: characters and stickers from the home page. [file, width, height]
const ART: Record<string, [string, number, number]> = {
  "Finance": ["side-uncle", 718, 1100],
  "Information, Publicity, Invitation & Session Management": ["sticker-radio", 360, 329],
  "Registration & Reception": ["sticker-ticket", 360, 230],
  "Certificate & Prize": ["sticker-marigold", 346, 360],
  "Transportation": ["sticker-taxi", 360, 333],
  "Accommodation": ["side-nani", 718, 1100],
  "Catering": ["side-chef", 702, 1100],
  "Hospitality": ["sticker-chai", 213, 360],
  "Venue Preparation": ["side-dancer", 618, 1100],
  "Website Maintenance": ["side-robot", 676, 1100],
  "Stationery & Logistics": ["sticker-clapperboard", 353, 360],
  "Stage, Light, Sound & Stall": ["side-singer", 733, 1100],
  "Sponsorship": ["side-thug", 682, 1100],
  "Design, Print & Media": ["sticker-film-reel", 360, 321],
  "Discipline": ["sticker-nimbu-mirchi", 294, 360],
  "Health & First Aid": ["sticker-marigold", 346, 360],
};

// Cut-outs share one canvas (570 x 732) and one face size, so any group of people lines up.
function Cutout({ src, alt, sizes, className = "" }: { src: string; alt: string; sizes: string; className?: string }) {
  return <Image src={src} alt={alt} width={570} height={732} sizes={sizes} className={`h-auto w-full ${className}`} />;
}

const Call = ({ person, className }: { person: TeamMember; className: string }) => (
  <a href={`tel:${person.phone.replace(/\s/g, "")}`} className={`inline-flex items-center gap-1.5 whitespace-nowrap font-semibold tabular-nums underline-offset-4 hover:underline ${className}`}>
    <Phone aria-hidden className="h-[0.9em] w-[0.9em] shrink-0" />{person.phone}
  </a>
);

// A framed sunburst with the person standing in it, head above its top edge.
function Star({ person, color, i, small = false }: { person: TeamMember; color: string; i: number; small?: boolean }) {
  const pad = small ? "px-1.5 pb-2 pt-1.5 sm:px-2" : "px-2.5 pb-3 pt-2.5 sm:px-3";
  return (
    <div className={`h-full border-[#fff4dc] bg-[#fff4dc] text-[#200d2b] ${small ? "border-[3px] shadow-[4px_4px_0_#200d2b]" : "border-[5px] shadow-[7px_7px_0_#200d2b]"}`}>
    <div className="ct-star relative aspect-square" style={{ background: `repeating-conic-gradient(from 5deg at 50% 78%, ${color} 0 10deg, color-mix(in srgb, ${color} 80%, #200d2b) 10deg 20deg)` }}>
      <div className="ct-rise absolute inset-x-0 bottom-0" style={{ "--i": i } as React.CSSProperties}>
        {person.photo ? (
          <Cutout src={person.photo} alt={person.name} sizes={small ? "(min-width: 768px) 12rem, 33vw" : "(min-width: 768px) 24rem, 50vw"} className="ct-person" />
        ) : (
          // no photo yet: their initials stand in the same spot
          <span role="img" aria-label={person.name} className={`ct-person block text-center leading-[0.8] text-[#200d2b] [container-type:inline-size] ${film.className}`}>
            <span className="block pb-[6cqw] text-[68cqw] tracking-[-0.04em]">{initials(person.name)}</span>
          </span>
        )}
      </div>
    </div>
    <div className={pad}>
      {!small && <p className="text-base font-semibold leading-none text-[#b3150f] sm:text-lg">Convener</p>}
      <p className={small ? "text-base font-bold leading-tight sm:text-lg" : `mt-1 text-2xl leading-[1.05] sm:text-3xl lg:text-[2.1rem] ${film.className}`}>{person.name}</p>
      <Call person={person} className={small ? "text-[12px] sm:text-base" : "mt-1 text-base sm:text-xl"} />
    </div>
    </div>
  );
}

// Written letters in a Hindi title (matras and half letters don't add width), used to size it.
const letters = (s: string) => [...new Intl.Segmenter("hi", { granularity: "grapheme" }).segment(s)].length;

// A department as a multi-star film poster: the Hindi title behind, the conveners in front of it, its two lines as dialogue.
export function DeptSection({ dept, id, index, total }: { dept: Department; id: string; index: number; total: number }) {
  const f = DEPT_FLAVOR[dept.name];
  const p = POSTER_PALETTES[index % POSTER_PALETTES.length];
  const leads = dept.people.filter(([, role]) => role === "Convener").map(([person]) => person);
  const crew = dept.people.filter(([, role]) => role !== "Convener").map(([person]) => person); // co-conveners
  const hindi = f.hindi.join(" ");
  const roomy = leads.length < 3; // one or two stars: the dialogue and the co-conveners stand beside them
  const solo = leads.length === 1;
  const odd = leads.length % 2 === 1;
  const size = letters(hindi);
  const [art, artW, artH] = ART[dept.name];
  const person = artH > 1000;
  const line = <p className={`w-fit -rotate-2 text-balance border-4 border-[#200d2b] bg-[#fff4dc] px-[0.5em] py-[0.35em] leading-[1.08] text-[#200d2b] shadow-[0.12em_0.12em_0_#200d2b] ${film.className}`}>“{f.caption}”</p>;

  const support = crew.length > 0 && (
    <div>
      <h4 className="w-fit bg-[#200d2b] px-3 py-1 text-xl font-bold text-[#ffc93d]">Co-conveners</h4>
      <ul className={`mt-10 grid grid-cols-3 gap-x-3 gap-y-10 sm:grid-cols-4 ${roomy ? "" : "lg:grid-cols-7"}`}>
        {crew.map((person, i) => (
          <li key={person.name}>
            <Star person={person} color={p.blocks[(i + 1) % p.blocks.length]} i={i} small />
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <section id={id} className="relative scroll-mt-16 overflow-clip" style={{ backgroundColor: p.main, color: p.ink }}>
      <div aria-hidden className="absolute inset-0 opacity-70" style={PRINT} />
      <div className="relative mx-auto max-w-[90rem] px-4 pt-10 sm:px-8 sm:pt-14">
        <div className="flex items-start justify-between gap-4 text-xl font-bold leading-tight sm:text-2xl">
          <h2 className="bg-[#200d2b] px-3 py-1 text-white">{dept.name}</h2>
          <span className="shrink-0 bg-[#200d2b] px-3 py-1 tabular-nums text-white">{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span>
        </div>

        <h3 className="mt-4">
          {/* sized by its length so every title fills the same width */}
          <span lang="hi" className={`ct-title -mb-[0.1em] block whitespace-nowrap leading-[1.2] ${film.className}`} style={{ color: p.title, textShadow: `0.03em 0.03em 0 ${p.edge}, 0.06em 0.06em 0 #200d2b`, fontSize: `min(${(112 / size).toFixed(2)}vw, ${(118 / size).toFixed(2)}rem, 13.5rem)` }}>{hindi}</span>
          <span className="mt-2 inline-block bg-[#200d2b] px-3 py-1 text-2xl font-bold leading-tight text-[#ffc93d] sm:text-4xl">{f.title}</span>
        </h3>

        {leads.length > 0 ? (
          <div className={roomy ? `lg:grid lg:items-center lg:gap-14 ${solo ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]" : "lg:grid-cols-2"}` : ""}>
            <ul className={`mt-16 grid grid-cols-2 gap-x-4 gap-y-16 sm:mt-24 ${solo ? "lg:grid-cols-1" : leads.length === 3 ? "md:grid-cols-3" : leads.length > 3 ? "md:grid-cols-4" : ""} ${roomy ? "" : "md:gap-x-6"}`}>
              {leads.map((person, i) => (
                <li key={person.name}>
                  <Star person={person} color={p.blocks[i % p.blocks.length]} i={i} />
                </li>
              ))}
              {/* an odd number of stars leaves a free spot on phones: the dialogue takes it */}
              {odd && <li className={`self-center text-2xl sm:text-4xl ${solo ? "lg:hidden" : "md:hidden"}`}>{line}</li>}
            </ul>
            <div className={`mt-12 space-y-12 ${roomy ? "lg:mt-24" : "sm:mt-16"}`}>
              <div className={`text-4xl sm:text-5xl ${solo ? "hidden lg:block lg:text-[5.5rem]" : odd ? "hidden md:block lg:text-7xl" : roomy ? "lg:text-6xl" : "lg:text-7xl"}`}>{line}</div>
              {support}
            </div>
          </div>
        ) : (
          <div className="mt-10 space-y-6">
            <div className="text-5xl sm:text-7xl">{line}</div>
            <p className="text-xl font-semibold sm:text-2xl">Student convenors of Junoon and Techno-aiMBiAtion.</p>
          </div>
        )}

        {/* closing line, with the department's character or sticker standing on the truck-art edge */}
        <div className="mt-14 flex items-end justify-between gap-4 sm:mt-20">
          <p className={`self-center pb-10 text-balance text-4xl leading-[1.1] sm:pb-14 sm:text-5xl lg:text-7xl ${film.className}`} style={{ color: p.title, textShadow: "0.04em 0.04em 0 #200d2b" }}>“{f.alt}”</p>
          <Image src={`/images/home/${art}.webp`} alt="" width={artW} height={artH} sizes="(min-width: 640px) 20rem, 34vw" className={person ? "ct-guest h-auto w-[34%] max-w-[19rem] shrink-0 self-end" : "ct-sway mb-8 h-auto w-[26%] max-w-[15rem] shrink-0 sm:mb-12"} />
        </div>
      </div>
      <div aria-hidden className="relative h-10 bg-[url(/images/home/truck-border.webp)] bg-[length:auto_100%] bg-repeat-x sm:h-14" />
    </section>
  );
}
