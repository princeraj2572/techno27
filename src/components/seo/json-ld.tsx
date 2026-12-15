import { ALL_EVENTS } from "@/features/events/data/all-events";
import type { EventData } from "@/features/events/data/event-types";
import { SITE_URL } from "@/lib/site";

// "Feb 16–17, 2027" -> ["2027-02-16", "2027-02-17"]. Throws on any other shape, so a typo fails the build
// instead of telling Google the wrong day.
export function isoDates(date: string): [string, string] {
  const m = /^Feb (\d{1,2})(?:–(\d{1,2}))?, (\d{4})$/.exec(date);
  if (!m) throw new Error(`Unreadable event date: "${date}"`);
  const day = (d: string) => `${m[3]}-02-${d.padStart(2, "0")}`;
  return [day(m[1]), day(m[2] ?? m[1])];
}

const ORGANIZER = { "@type": "CollegeOrUniversity", name: "O.P. Jindal University, Raigarh", url: "https://www.opju.ac.in" };
const ADDRESS = { "@type": "PostalAddress", addressLocality: "Raigarh", addressRegion: "Chhattisgarh", addressCountry: "IN" };
const SHARED = {
  "@context": "https://schema.org",
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  image: [`${SITE_URL}/images/brand/share.jpg`],
  organizer: ORGANIZER,
};
const FEST = { "@type": "Festival", name: "Techno-aiMBiAtion 2027", url: SITE_URL };

function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

const OTHER_NAMES = ["Technorollix 2027", "Techno aimbiation", "technoaimbiation"];

export function FestJsonLd() {
  const days = ALL_EVENTS.flatMap((e) => isoDates(e.date)).sort();
  return (<>
    {/* the name Google prints above each result (it guessed "OPJU" without this) */}
    <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "Techno-aiMBiAtion", alternateName: OTHER_NAMES, url: `${SITE_URL}/` }} />
    <JsonLd data={{
      ...SHARED, ...FEST,
      alternateName: OTHER_NAMES,
      description: "The annual techno-cultural fest of O.P. Jindal University, Raigarh, earlier known as Technorollix.",
      startDate: days[0], endDate: days[days.length - 1],
      location: { "@type": "Place", name: "O.P. Jindal University", address: ADDRESS },
    }} />
  </>);
}

export function EventJsonLd({ event }: { event: EventData }) {
  const [startDate, endDate] = isoDates(event.date);
  return (
    <JsonLd data={{
      ...SHARED,
      "@type": "Event",
      name: `${event.name} | Techno-aiMBiAtion 2027`,
      url: `${SITE_URL}/events/${event.slug}`,
      description: event.about,
      startDate, endDate,
      location: { "@type": "Place", name: `${event.venue}, O.P. Jindal University`, address: ADDRESS },
      superEvent: FEST,
    }} />
  );
}
