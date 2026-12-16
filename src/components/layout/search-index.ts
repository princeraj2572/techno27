// What the phone menu's search looks through: the site's pages, every fest event and every competition.
// Loaded only when someone opens the menu (mobile-menu.tsx imports it dynamically): the event data carries
// rules and descriptions, too heavy to ship with the navbar on every page.
import { ALL_EVENTS } from "@/features/events/data/all-events";
import { seedEvents } from "@/features/events/data/seed-events";

export type SearchItem = { kind: "Pages" | "Events" | "Competitions"; label: string; sub: string; href: string; text: string };

const PAGES: [string, string, string][] = [
  ["Home", "/", "The fest at a glance"],
  ["About", "/about", "The story of the fest"],
  ["Events", "/events", "All 16 fest events"],
  ["Schedule", "/schedule", "16–18 Feb, day by day"],
  ["Junoon '27", "/junoon", "Celebrity night"],
  ["Creatorverse", "/creatorverse", "For creators"],
  ["Gallery", "/gallery", "Photos from past editions"],
  ["Sponsors", "/sponsors", "Our partners"],
  ["Contact", "/contact", "The team and how to reach us"],
];

const shortDate = (d: string) => d.replace(/,\s*\d{4}$/, "").replace(/^(\w+) (.+)$/, "$2 $1"); // "Feb 16–17, 2027" -> "16–17 Feb"
const team = (n: number) => (n > 1 ? `team of up to ${n}` : "solo");

export const SEARCH_ITEMS: SearchItem[] = [
  ...PAGES.map(([label, href, sub]) => ({ kind: "Pages" as const, label, sub, href, text: label.toLowerCase() })),
  ...ALL_EVENTS.map((e) => {
    const n = seedEvents.filter((s) => s.mainEvent === e.slug).length;
    const prize = /\d/.test(e.prize) ? `, ${e.prize} in prizes` : "";
    return { kind: "Events" as const, label: e.name, sub: `${n > 1 ? `${n} competitions` : e.category}${prize}`, href: `/events/${e.slug}`, text: `${e.name} ${e.category} ${e.tagline}`.toLowerCase() };
  }),
  ...seedEvents
    .filter((s) => s.name.includes(": "))
    .map((s) => {
      const fest = ALL_EVENTS.find((e) => e.slug === s.mainEvent)!;
      const name = s.name.slice(fest.name.length + 2);
      return { kind: "Competitions" as const, label: name, sub: `${fest.name}, ${shortDate(fest.date)}, ${team(s.teamSize)}`, href: `/events/${fest.slug}`, text: `${name} ${fest.name} ${fest.category}`.toLowerCase() };
    }),
];

/** Best matches first: names starting with the query, then names containing it, then the rest of the text. */
export function search(q: string, limit = 12): SearchItem[] {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  const rank = (i: SearchItem) => (i.label.toLowerCase().startsWith(t) ? 0 : i.label.toLowerCase().includes(t) ? 1 : 2);
  return SEARCH_ITEMS.filter((i) => i.text.includes(t)).sort((a, b) => rank(a) - rank(b)).slice(0, limit);
}
