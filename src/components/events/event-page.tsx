import Link from "next/link";
import { RegisterLink } from "./register-link";
import { EventBackLink } from "./back-link";
import { EventJsonLd } from "@/components/seo/json-ld";
import { SideCast } from "@/components/home/side-cast";
import { EVENT_TADKA } from "./event-tadka";
import { EVENT_FORMAT, LineupBlock, RulesBlock } from "./event-format";
import { EventPhotos } from "./event-photos";
import { hasStar, HeroStar, JoinStar } from "./event-star";
import { ArrowLeft, ArrowRight, CalendarDays, Clock, FileText, MapPin, Trophy, Users, Wallet } from "lucide-react";
import { getEventRegistrationCountsAction } from "@/features/events/event-actions";
import { ALL_EVENTS } from "@/features/events/data/all-events";
import type { EventData } from "@/features/events/data/event-types";
import { patternStyle } from "@/features/events/data/event-themes";
import { CULTURES } from "@/components/indie/culture-art";
import { Postmark, Stamp } from "@/components/indie/stamp";
import { LogoSlot } from "@/components/indie/media";
import { Marquee, PageShell, serif } from "@/components/indie";

// The shared event page layout. Each folder under src/app/events/<slug>/ passes in its own data.ts,
// so one event can be customised (or its page replaced entirely) without touching the others.
export async function EventPage({ event }: { event: EventData }) {
  const index = ALL_EVENTS.findIndex((e) => e.slug === event.slug);
  const next = ALL_EVENTS[(index + 1) % ALL_EVENTS.length];
  const prev = ALL_EVENTS[(index + ALL_EVENTS.length - 1) % ALL_EVENTS.length];
  const media = event.media ?? {};
  const t = event.theme;
  const culture = CULTURES[event.slug];
  const pattern = patternStyle(t.pattern, t.patternColor);
  const tadka = EVENT_TADKA[event.slug];
  const format = EVENT_FORMAT[event.slug] ?? { about: "About", rulesTitle: "Rules", rules: "plain" as const, lineupTitle: "The lineup", lineup: "plain" as const };
  const counts = await getEventRegistrationCountsAction(event.slug);
  const coordinators = [event.contact, ...(event.moreContacts ?? [])];

  const facts = [
    { Icon: CalendarDays, label: "Date", value: event.date },
    { Icon: Clock, label: "Time", value: event.time },
    { Icon: MapPin, label: "Venue", value: event.venue },
    { Icon: Users, label: "Team size", value: event.teamSize },
    { Icon: Trophy, label: "Prize pool", value: event.prize },
    { Icon: Wallet, label: "Entry fee", value: event.fee },
  ];

  const cardStyle = { background: t.card, color: t.cardInk, border: `2px solid ${t.accent2}`, boxShadow: `5px 5px 0 ${t.accent2}` };
  const pill = { background: t.accent, color: t.accentInk, border: "2px solid #000", boxShadow: "3px 3px 0 #000" };

  return (
    <PageShell>
      <EventJsonLd event={event} />
      {/* Hero — themed to the event's culture */}
      <section className="relative overflow-hidden" style={{ background: `linear-gradient(160deg, ${t.bg} 0%, ${t.bg2} 100%)`, color: t.ink }}>
        <div aria-hidden className="absolute inset-0 opacity-30" style={pattern} />
        {!hasStar(event.slug) && tadka && <SideCast right={tadka.cast} />}
        <p aria-hidden className="pointer-events-none absolute -bottom-8 -left-4 select-none whitespace-nowrap text-[9rem] sm:text-[13rem] font-extrabold uppercase leading-none opacity-[0.08]">
          {culture?.state ?? event.category}
        </p>

        {/* back link first, above the stamp on phones and above the whole hero on larger screens */}
        <div className="relative mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-8">
          <EventBackLink slug={event.slug} className="inline-flex items-center gap-1.5 border-2 px-3 py-1.5 text-base font-bold uppercase tracking-wider transition hover:-translate-y-0.5 sm:text-lg" style={{ color: t.ink, borderColor: t.ink }} />
        </div>

        <div className="relative mx-auto grid max-w-5xl items-center gap-10 px-4 pb-8 pt-6 sm:px-6 sm:pb-14 sm:pt-8 md:grid-cols-[1fr_auto] md:gap-12">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-3 py-1 text-sm font-bold uppercase tracking-[0.25em] -rotate-1 lg:px-5 lg:py-2 lg:text-lg" style={pill}>Event {String(index + 1).padStart(2, "0")}</span>
              <span className="border-2 px-3 py-0.5 text-sm font-bold uppercase tracking-widest lg:border-[3px] lg:px-5 lg:py-1.5 lg:text-lg" style={{ borderColor: t.ink }}>{event.category}</span>
            </div>

            <div className="flex items-center gap-3">
              {media.logo && <LogoSlot src={media.logo} alt={`${event.name} logo`} label="Logo" size="h-14 w-14" shape="rounded-full" className="bg-white/40" />}
              <div>
                <p className={`text-2xl uppercase tracking-[0.18em] ${serif.className}`}>{culture?.state}</p>
                <p className="text-[11px] font-bold uppercase tracking-[0.4em]" style={{ color: t.soft }}>Bharat · {culture?.landmark}</p>
              </div>
              {tadka && (
                <span className="ml-1 -rotate-6 border-[3px] border-double px-2.5 py-1 text-sm font-extrabold uppercase tracking-wider" style={{ borderColor: t.ink, color: t.ink }}>{tadka.greeting}</span>
              )}
            </div>

            <h1 className="text-5xl font-extrabold uppercase leading-[0.9] tracking-tight sm:text-8xl break-words">{event.name}</h1>
            <p className="text-xl font-semibold sm:text-3xl" style={{ color: t.soft }}>{event.tagline}</p>
            {tadka && (
              <p className="w-fit -rotate-1 border-2 border-black px-3 py-1.5 text-base font-extrabold uppercase tracking-wide shadow-[3px_3px_0_0_#000] sm:text-lg" style={{ background: t.accent, color: t.accentInk }}>
                “{tadka.line}”
              </p>
            )}

            <p className="flex flex-wrap gap-x-5 gap-y-1 text-base font-semibold sm:text-lg">
              <span className="flex items-center gap-1.5"><CalendarDays className="h-5 w-5" />{event.date}</span>
              <span className="flex items-center gap-1.5"><MapPin className="h-5 w-5" />{event.venue}</span>
              <span className="flex items-center gap-1.5"><Trophy className="h-5 w-5" />{event.prize}</span>
            </p>

            {/* Registration ticket: total registered participants for this event */}
            <div className="flex w-fit items-stretch border-2 border-black shadow-[4px_4px_0_0_#000]" aria-label={`${counts.total} participants registered`}>
              <div className="flex items-center px-5 py-2.5" style={{ background: t.accent, color: t.accentInk }}>
                <span className={`text-5xl leading-none tabular-nums ${serif.className}`}>{counts.total}</span>
              </div>
              <div className="flex items-center border-l-2 border-dashed border-black px-4 py-2.5 text-sm font-bold uppercase leading-tight tracking-[0.2em]" style={{ background: t.card, color: t.cardInk }}>
                Participants<br />registered
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <RegisterLink slug={event.slug} className="inline-block px-6 py-3 text-base font-bold uppercase tracking-widest transition hover:-translate-y-0.5 sm:px-8 sm:text-lg" style={pill}>Register now</RegisterLink>
              {event.subEvents.length > 0 && (
                <a href="#lineup" className="inline-block border-2 px-6 py-3 text-base font-bold uppercase tracking-widest sm:px-8 sm:text-lg transition hover:-translate-y-0.5" style={{ borderColor: t.ink }}>See the lineup</a>
              )}
            </div>
          </div>

          <div className="group relative order-first mx-auto w-72 max-w-full md:order-none lg:w-96">
            <Stamp slug={event.slug} name={event.name} category={event.category} number={index + 1} image={media.image} prize={event.prize} />
            <Postmark lines={false} className="pointer-events-none absolute -left-9 -top-9 z-10 h-24 w-24 -rotate-12 opacity-70 mix-blend-multiply" />
            {hasStar(event.slug) && <HeroStar slug={event.slug} ink={t.ink} />}
          </div>
        </div>
      </section>
      {/* truck-art seam under the hero */}
      <div aria-hidden className="h-9 border-y-2 border-black sm:h-11" style={{ backgroundImage: "url(/images/home/truck-border.webp)", backgroundSize: "auto 100%", backgroundRepeat: "repeat-x" }} />

      {/* Motif strip */}
      <Marquee
        className="-rotate-1 py-1.5 text-lg font-bold uppercase tracking-wider"
        style={{ background: t.accent, color: t.accentInk }}
        text={t.motif}
        speed={36}
      />

      {/* Body */}
      <section className="relative" style={{ background: t.bg2, color: t.ink }}>
        <div aria-hidden className="absolute inset-0 opacity-[0.14]" style={pattern} />
        <div className="relative mx-auto max-w-5xl space-y-10 px-4 py-10 sm:space-y-14 sm:px-6 sm:py-14">
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:grid-cols-3 sm:gap-4">
            {facts.map(({ Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3 px-4 py-3 sm:p-4" style={{ ...cardStyle, borderLeft: `8px solid ${t.accent}` }}>
                <Icon className="mt-0.5 h-6 w-6 shrink-0" style={{ color: t.accent }} />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.25em] opacity-60">{label}</p>
                  <p className="text-lg font-bold leading-tight">{value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <h2 className={`mb-4 text-3xl sm:text-4xl ${serif.className}`} style={{ color: t.ink }}>{format.about}</h2>
              <p className="whitespace-pre-line text-lg leading-snug sm:text-xl">{event.about}</p>
              <p className="mt-4 border-l-4 pl-4 text-lg font-semibold italic" style={{ borderColor: t.accent, color: t.soft }}>
                Inspired by {culture?.landmark} · {culture?.state}
              </p>
            </div>
            <div>
              <h2 className={`mb-4 text-3xl sm:text-4xl ${serif.className}`}>{format.rulesTitle}</h2>
              <RulesBlock kind={format.rules} rules={event.rules} t={t} />
              {event.rulebook && (
                <a href={event.rulebook} target="_blank" rel="noopener" className="mt-6 inline-flex items-center gap-2 px-5 py-3 text-base font-bold uppercase tracking-wider transition hover:-translate-y-0.5" style={pill}>
                  <FileText aria-hidden className="h-5 w-5 shrink-0" /> Full rulebook (PDF)
                </a>
              )}
            </div>
          </div>

          {event.subEvents.length > 0 && (
            <div id="lineup" className="scroll-mt-24">
              <h2 className={`mb-4 text-3xl sm:text-4xl ${serif.className}`}>{format.lineupTitle}</h2>
              <LineupBlock kind={format.lineup} items={event.subEvents} info={event.subEventInfo} t={t} />
            </div>
          )}

          <div className="p-5 sm:p-6" style={cardStyle}>
            <p className="text-xs font-bold uppercase tracking-[0.3em] opacity-60">
              Event coordinator{coordinators.length > 1 ? "s" : ""}
            </p>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              {coordinators.map((c) => (
                <div key={`${c.name}-${c.phone}`} className="flex items-center gap-4">
                  {c.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image} alt={c.name} className="h-20 w-20 shrink-0 border-2 border-black object-cover shadow-[3px_3px_0_0_#000]" />
                  ) : (
                    <div
                      aria-hidden
                      className={`flex h-20 w-20 shrink-0 items-center justify-center border-2 border-black text-4xl shadow-[3px_3px_0_0_#000] ${serif.className}`}
                      style={{ background: t.accent, color: t.accentInk }}
                    >
                      {c.name[0]?.toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className={`text-2xl leading-tight ${serif.className}`}>{c.name}</p>
                    {c.phone && <a href={`tel:${c.phone.replace(/[^+\d]/g, "")}`} className="text-lg font-semibold tabular-nums hover:underline">{c.phone}</a>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* real photos from last time, where we have them */}
      <EventPhotos slug={event.slug} name={event.name} accent={t.accent} />

      {/* Register + neighbours */}
      <section className="relative" style={{ background: t.accent2, color: "#fff" }}>
        <div aria-hidden className="absolute inset-0 opacity-20" style={patternStyle(t.pattern, "#ffffff")} />
        <div className="relative mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-2 sm:flex-row sm:items-end sm:gap-6">
          {hasStar(event.slug) && <JoinStar slug={event.slug} ink={t.ink} />}
          <div className="w-full flex-1 p-5 text-center sm:mb-6 sm:p-8" style={{ background: t.card, color: t.cardInk, border: "2px solid #000", boxShadow: "6px 6px 0 #000" }}>
            <p className="text-xs font-bold uppercase tracking-[0.3em] opacity-60">Admit one · {culture?.state}</p>
            <h2 className={`mt-2 text-4xl sm:text-5xl ${serif.className}`}>Join {event.name}</h2>
            <p className="mt-2 text-lg leading-snug sm:text-xl">Sign up with your OPJU email for free entry, then pick this event from your dashboard.</p>
            <RegisterLink slug={event.slug} className="mt-5 inline-block px-8 py-3 text-lg font-bold uppercase tracking-widest transition hover:-translate-y-0.5" style={pill}>Register now</RegisterLink>
          </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-base font-bold uppercase tracking-wider sm:mt-10 sm:text-lg">
            <Link href={`/events/${prev.slug}`} className="flex items-center gap-2 hover:underline"><ArrowLeft className="h-5 w-5" /> {prev.name}</Link>
            <Link href={`/events/${next.slug}`} className="flex items-center gap-2 hover:underline">{next.name} <ArrowRight className="h-5 w-5" /></Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

export function eventMetadata(event: EventData) {
  const prize = /\d/.test(event.prize) ? ` Prize pool ${event.prize}.` : "";
  return {
    title: `${event.name} | Techno-aiMBiAtion 2027`,
    description: `${event.tagline} ${event.name} at the O.P. Jindal University fest, Raigarh: ${event.date}, ${event.venue}.${prize} See rules, timings and contacts.`,
  };
}
