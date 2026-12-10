"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Re-runs the analytics page's server queries every 30s so "Right now" stays live. Pauses while the tab is hidden. */
export default function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) router.refresh(); }, 30_000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}
