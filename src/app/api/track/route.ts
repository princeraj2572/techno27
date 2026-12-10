import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { connectToDatabase } from "@/lib/mongodb";
import { PageView } from "@/features/analytics/pageView.model";
import { AUTH_COOKIE, JWT_SECRET } from "@/lib/auth";

// Most bots never run JavaScript, so they never send the beacon; this catches the ones that do and say so.
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget|python|axios|node-fetch|monitor/i;
const STAFF = /^\/(dev|admin|event-manager)(\/|$)/; // staff clicks would drown the public numbers

/** Page-view beacon from components/analytics-beacon.tsx. Always answers 204 so it never shows errors to visitors. */
export async function POST(req: NextRequest) {
  const done = new NextResponse(null, { status: 204 });
  // local dev shares the live database: only the deployed site records visits
  if (process.env.NODE_ENV !== "production") return done;
  try {
    const ua = req.headers.get("user-agent") ?? "";
    if (!ua || BOT.test(ua)) return done;
    const body = await req.json().catch(() => null);
    const path = typeof body?.path === "string" ? body.path.split("?")[0].slice(0, 200) : "";
    if (!path.startsWith("/") || STAFF.test(path) || path.startsWith("/api")) return done;

    let ref: string | undefined;
    try {
      const host = new URL(String(body?.ref ?? "")).hostname.replace(/^www\./, "");
      if (host && host !== req.nextUrl.hostname && host !== (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0]) ref = host;
    } catch { /* no or bad referrer */ }

    const device = /ipad|tablet/i.test(ua) ? "tablet" : /mobi|android|iphone/i.test(ua) ? "mobile" : "desktop";
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "";
    const day = new Date().toISOString().slice(0, 10);
    const visitor = createHash("sha256").update(`${JWT_SECRET()}|${day}|${ip}|${ua}`).digest("hex").slice(0, 24);

    await connectToDatabase();
    await PageView.create({ path, ref, device, visitor, signedIn: req.cookies.has(AUTH_COOKIE) });
  } catch { /* analytics must never break the site */ }
  return done;
}
