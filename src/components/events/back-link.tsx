"use client";
// Back button on the (static) event pages. Opened from Browse events (?from=selection) or My teams
// (?from=teams), it goes back there; from anywhere else, to the public list of events.
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function EventBackLink({ slug, className, style }: { slug: string; className?: string; style?: React.CSSProperties }) {
  const [from, setFrom] = useState<string | null>(null);
  useEffect(() => setFrom(new URLSearchParams(location.search).get("from")), []);
  const [href, label] =
    from === "selection" ? [`/events-selection#${slug}`, "Back to my events"]
    : from === "teams" ? ["/team-details", "Back to my teams"]
    : ["/events", "All events"];
  return (
    <Link href={href} className={className} style={style}>
      <ArrowLeft className="h-5 w-5" /> {label}
    </Link>
  );
}
