import type { MetadataRoute } from "next";
import { ALL_EVENTS } from "@/features/events/data/all-events";
import { SITE_URL } from "@/lib/site";

// /sponsors and /creatorverse are left out (and noindex) while they show sample content.
const PAGES = ["", "/events", "/schedule", "/junoon", "/about", "/gallery", "/contact"];

export default function sitemap(): MetadataRoute.Sitemap {
  return [...PAGES, ...ALL_EVENTS.map((e) => `/events/${e.slug}`)].map((p) => ({ url: SITE_URL + p }));
}
