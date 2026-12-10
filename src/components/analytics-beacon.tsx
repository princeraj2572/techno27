"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Sends one page view per route change to /api/track (see the dev Analytics page). */
export default function AnalyticsBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    const body = JSON.stringify({ path: pathname, ref: document.referrer });
    if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
      fetch("/api/track", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }
  }, [pathname]);
  return null;
}
