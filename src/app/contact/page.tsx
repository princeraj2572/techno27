import { PageShell, blockHindi } from "@/components/indie";
import { DEPARTMENTS, POSTER_PALETTES } from "@/data/dummy";
import { DeptSection, outlined, rays } from "@/components/events/dept-section";
import { DeptNav } from "@/components/events/dept-nav";
import { DeptCalendar } from "@/components/events/dept-calendar";

export const metadata = { title: "Contact | Techno-aiMBiAtion 2027" };

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function ContactPage() {
  return (
    <PageShell>
      {/* Heading: "Tera bhai sabkuch sambhal lega" as the biggest flex banner on the street */}
      <section className="relative overflow-hidden text-white" style={rays("#d1006c", "#b8005f", "50% 115%")}>
        <div className="mx-auto flex max-w-7xl flex-col items-center px-4 pb-10 pt-10 text-center sm:px-6 sm:pb-12">
          <p className="bg-[#1b1464] px-4 py-1.5 text-base font-bold text-[#ffe100] sm:text-2xl">Team · The people behind Techno-aiMBiAtion &apos;27</p>
          <h1 className="mt-6 -rotate-3">
            <span className="sr-only">Team — Tera bhai sabkuch sambhal lega</span>
            <span aria-hidden lang="hi" className={`block whitespace-nowrap text-[19vw] leading-[1.15] text-[#ffe100] lg:text-[min(15rem,27svh)] ${blockHindi.className}`} style={outlined("#1b1464", 0.045)}>तेरा भाई</span>
            <span aria-hidden lang="hi" className={`block whitespace-nowrap text-[8vw] leading-[1.25] text-white lg:text-[min(6.6rem,12svh)] ${blockHindi.className}`} style={outlined("#1b1464", 0.05)}>सबकुछ संभाल लेगा</span>
          </h1>
          <p className="mt-8 max-w-5xl text-xl font-bold leading-snug sm:text-3xl">Tera bhai sabkuch sambhal lega — meet the crew keeping the fest running</p>
        </div>
      </section>

      {/* Venue / email */}
      <section className="bg-[#1b1464] text-white">
        <dl className="mx-auto grid max-w-7xl gap-x-10 gap-y-5 px-4 py-8 sm:px-6 md:grid-cols-[auto_auto] md:justify-between">
          {[
            ["Venue", "O.P. Jindal University, Raigarh, Chhattisgarh"],
            ["Email", "techfest@opju.ac.in"],
          ].map(([l, v]) => (
            <div key={l}>
              <dt className="text-lg font-bold text-[#ffe100]">{l}</dt>
              <dd className="break-words text-2xl font-bold leading-tight sm:text-3xl">{l === "Email" ? <a href={`mailto:${v}`} className="underline decoration-2 underline-offset-4">{v}</a> : v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Right-side pop-up: shows the department in view, tap for the full list */}
      <DeptNav items={DEPARTMENTS.map((d) => ({ id: slugify(d.name), name: d.name }))} />

      {/* One section per department */}
      <DeptCalendar
        ids={DEPARTMENTS.map((d) => slugify(d.name))}
        names={DEPARTMENTS.map((d) => d.name)}
        tints={DEPARTMENTS.map((_, i) => POSTER_PALETTES[i % POSTER_PALETTES.length].main)}
        pages={DEPARTMENTS.map((d, i) => <DeptSection key={d.name} dept={d} index={i} total={DEPARTMENTS.length} />)}
      />

      <p className="bg-[#1b1464] px-4 py-4 text-center text-base font-semibold text-white">
        Organizing team for Techno-aiMBiAtion 2027 (16–18 February). Hover a card for the cheekier caption.
      </p>
    </PageShell>
  );
}
