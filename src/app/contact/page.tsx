import { Band, PageShell, blockHindi } from "@/components/indie";
import { DEPARTMENTS, POSTER_PALETTES } from "@/data/dummy";
import { DeptSection } from "@/components/events/dept-section";
import { DeptNav } from "@/components/events/dept-nav";
import { DeptCalendar } from "@/components/events/dept-calendar";

export const metadata = {
  title: "Contact | Techno-aiMBiAtion 2027",
  description: "Phone numbers of the team behind Techno-aiMBiAtion 2027 at O.P. Jindal University, Raigarh: registration, accommodation, transport, events and more.",
};

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function ContactPage() {
  return (
    <PageShell>
      {/* Heading: "Tera bhai sabkuch sambhal lega" as a logo-style lockup */}
      <Band tone="teal" art="gold" artCenterRight className="!max-w-6xl !py-14">
        <div>
          <div>
            <p className="mb-5 text-sm font-bold uppercase tracking-[0.4em] text-[#ffd34d]">Team · The people behind Techno-aiMBiAtion &apos;27</p>
            <h1>
              <span className="sr-only">Team — Tera bhai sabkuch sambhal lega</span>
              <span aria-hidden className="relative block w-fit">
                <span
                  className={`block text-[4.2rem] leading-[1.12] text-[#ffb800] sm:text-[9rem] ${blockHindi.className}`}
                  style={{ textShadow: "6px 6px 0 #ff2d8a" }}
                >
                  तेरा भाई
                </span>
                {[["-right-6 top-3", "#ff2d8a"], ["left-24 -top-2", "#ffd34d"], ["right-8 bottom-6", "#ffd34d"]].map(([pos, c], i) => (
                  <svg key={i} viewBox="0 0 20 20" className={`absolute h-5 w-5 ${pos}`} fill={c}><path d="M10 0 L13 7 L20 10 L13 13 L10 20 L7 13 L0 10 L7 7 Z" /></svg>
                ))}
              </span>
              <span
                aria-hidden
                className={`mt-1 block text-[2.1rem] leading-[1.2] text-[#efe6d0] sm:text-7xl ${blockHindi.className}`}
                style={{ textShadow: "5px 5px 0 #052f2c" }}
              >
                सबकुछ संभाल लेगा
              </span>
            </h1>
            <p className="mt-5 text-sm font-bold uppercase tracking-[0.3em] text-[#ffd34d] sm:text-base">Tera bhai sabkuch sambhal lega — meet the crew keeping the fest running</p>
          </div>
        </div>
      </Band>

      {/* Venue / email / phone */}
      <Band tone="amber" mandala className="!py-10">
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ["Venue", "O.P. Jindal University, Raigarh, Chhattisgarh"],
            ["Email", "techfest@opju.ac.in"],
          ].map(([l, v]) => (
            <div key={l} className="border-2 border-black bg-[#f5edd8] p-4 shadow-[4px_4px_0_0_#000]">
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-black/50">{l}</p>
              <p className="mt-1 break-words font-semibold leading-snug text-black">{l === "Email" ? <a href={`mailto:${v}`} className="underline underline-offset-2">{v}</a> : v}</p>
            </div>
          ))}
        </div>
      </Band>

      {/* Right-side pop-up: shows the department in view, tap for the full list */}
      <DeptNav items={DEPARTMENTS.map((d) => ({ id: slugify(d.name), name: d.name }))} />

      {/* One section per department */}
      <DeptCalendar
        ids={DEPARTMENTS.map((d) => slugify(d.name))}
        names={DEPARTMENTS.map((d) => d.name)}
        tints={DEPARTMENTS.map((_, i) => POSTER_PALETTES[i % POSTER_PALETTES.length].main)}
        pages={DEPARTMENTS.map((d, i) => <DeptSection key={d.name} dept={d} index={i} total={DEPARTMENTS.length} />)}
      />

      <p className="bg-black py-3 text-center text-xs uppercase tracking-widest text-[#f5edd8]/60">
        Organizing team for Techno-aiMBiAtion 2027 (16–18 February). Hover a card for the cheekier caption.
      </p>
    </PageShell>
  );
}
