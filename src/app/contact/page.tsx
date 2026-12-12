import Image from "next/image";
import { PageShell } from "@/components/indie";
import { DesiWallpaper } from "@/components/indie/desi-wallpaper";
import { DEPARTMENTS, POSTER_PALETTES } from "@/data/dummy";
import { DeptSection, film } from "@/components/events/dept-section";
import { DeptNav } from "@/components/events/dept-nav";

export const metadata = { title: "Contact | Techno-aiMBiAtion 2027" };

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const ITEMS = DEPARTMENTS.map((d) => ({ id: slugify(d.name), name: d.name }));

// What bhai is handling, in stickers the home page already uses.
const THINGS = ["chai", "taxi", "clapperboard", "marigold", "radio", "film-reel", "ticket"];

export default function ContactPage() {
  return (
    <PageShell>
      {/* Uncle panics, bhai stands cool while the whole fest spins around him: "Tera bhai sabkuch sambhal lega" */}
      <section className="ct-open relative overflow-hidden bg-[#3a0714] text-white">
        <DesiWallpaper veil={0.6} />
        <div className="relative mx-auto flex max-w-[100rem] flex-col items-center px-4 pt-8 sm:px-8 lg:h-[calc(100svh-4rem-3.5rem)] lg:max-h-[58rem] lg:min-h-[34rem] lg:flex-row lg:gap-[2vw] lg:pt-0">
          <div className="relative z-10 w-full text-center lg:w-[58%] lg:self-start lg:pt-[7svh] lg:text-left">
            <p className="ct-up text-xl font-bold leading-tight sm:text-2xl" style={{ animationDelay: ".9s" }}>Team · The people behind Techno-aiMBiAtion &apos;27</p>
            <h1 className="mt-3">
              <span className="sr-only">Team — Tera bhai sabkuch sambhal lega</span>
              <span aria-hidden lang="hi" className={`ct-up block whitespace-nowrap text-[26vw] leading-[1.15] text-[#ffb800] [text-shadow:0.03em_0.03em_0_#e4311f,0.06em_0.06em_0_#200d2b] lg:text-[min(17vw,18rem,37svh)] ${film.className}`} style={{ animationDelay: ".25s" }}>तेरा भाई</span>
              <span aria-hidden lang="hi" className={`flex justify-center gap-[0.24em] whitespace-nowrap text-[11.6vw] leading-[1.25] [text-shadow:0.035em_0.035em_0_#e4311f,0.07em_0.07em_0_#200d2b] lg:justify-start lg:text-[min(7.4vw,7.8rem,16svh)] ${film.className}`}>
                {["सबकुछ", "संभाल", "लेगा"].map((w, i) => <span key={w} className="ct-up" style={{ animationDelay: `${0.5 + i * 0.1}s` }}>{w}</span>)}
              </span>
            </h1>
          </div>

          {/* the one who is not handling it: cropped by the truck-art edge, wide screens only */}
          <div aria-hidden className="absolute bottom-0 left-[24%] hidden h-[34%] lg:block">
            <Image src="/images/home/side-uncle.webp" alt="" width={718} height={1100} sizes="16vw" className="ct-peek h-[165%] w-auto max-w-none" style={{ animationDelay: ".9s" }} />
          </div>

          {/* every size here is a share of this square */}
          <div aria-hidden className="relative -mb-[6vw] mt-[9vw] aspect-square w-[88vw] max-w-[34rem] shrink-0 lg:mb-0 lg:mt-0 lg:w-[min(42%,84svh)] lg:max-w-none lg:self-end">
            <Image src="/images/home/sticker-dhamaka-burst.webp" alt="" width={360} height={281} priority className="ct-burst absolute inset-x-[2%] top-[12%] h-auto w-[96%]" />
            <div className="ct-orbit absolute inset-[4%]">
              {THINGS.map((t, i) => (
                <div key={t} className="absolute inset-0" style={{ rotate: `${(i * 360) / THINGS.length}deg` }}>
                  <div className="absolute left-1/2 top-0 w-[19%] -translate-x-1/2 -translate-y-1/2" style={{ rotate: `${(i * -360) / THINGS.length}deg` }}>
                    <div className="ct-upright"><Image src={`/images/home/sticker-${t}.webp`} alt="" width={360} height={360} priority className="ct-pop h-auto w-full object-contain" style={{ animationDelay: `${0.75 + i * 0.07}s` }} /></div>
                  </div>
                </div>
              ))}
            </div>
            <Image src="/images/home/side-thug.webp" alt="" width={682} height={1100} priority sizes="(min-width: 1024px) 32vw, 55vw" className="ct-bhai absolute bottom-0 left-1/2 h-[98%] w-auto max-w-none -translate-x-1/2" />
          </div>
        </div>
        {/* truck-art edge */}
        <div aria-hidden className="relative z-10 h-14 bg-[url(/images/home/truck-border.webp)] bg-[length:auto_100%] bg-repeat-x" />
      </section>

      {/* Venue, email and every department one tap away */}
      <section className="relative bg-[#200d2b] py-12 text-white sm:py-16">
        <DesiWallpaper veil={0.82} />
        <div className="relative mx-auto grid max-w-[90rem] gap-12 px-4 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-16">
          <div>
            <p className={`text-4xl leading-[1.08] sm:text-5xl ${film.className}`}>Tera bhai sabkuch sambhal lega — meet the crew keeping the fest running</p>
            <dl className="mt-8 space-y-5">
              {[
                ["Venue", "O.P. Jindal University, Raigarh, Chhattisgarh"],
                ["Email", "techfest@opju.ac.in"],
              ].map(([l, v]) => (
                <div key={l}>
                  <dt className="text-lg font-semibold text-[#ffb000]">{l}</dt>
                  <dd className="break-words text-2xl font-bold leading-tight">{l === "Email" ? <a href={`mailto:${v}`} className="underline decoration-2 underline-offset-4">{v}</a> : v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <nav aria-label="Departments">
            <ul className="grid gap-3 sm:grid-cols-2">
              {ITEMS.map(({ id, name }, i) => {
                const p = POSTER_PALETTES[i % POSTER_PALETTES.length];
                return (
                  <li key={id}>
                    <a href={`#${id}`} className="flex h-full items-center border-[3px] border-[#fff4dc] px-4 py-3 text-lg font-bold leading-tight shadow-[4px_4px_0_#000] transition-transform hover:-translate-y-0.5 hover:-rotate-1" style={{ background: p.main, color: p.ink }}>{name}</a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </section>

      {/* Floating button: shows the department in view, tap for the full list */}
      <DeptNav items={ITEMS} />

      {DEPARTMENTS.map((d, i) => <DeptSection key={d.name} dept={d} id={ITEMS[i].id} index={i} total={DEPARTMENTS.length} />)}

      <p className="bg-[#200d2b] px-4 py-5 text-center text-base font-semibold text-white">
        Organizing team for Techno-aiMBiAtion 2027 (16–18 February). Hover a card for the cheekier caption.
      </p>
    </PageShell>
  );
}
