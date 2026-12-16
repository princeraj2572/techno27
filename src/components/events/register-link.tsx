"use client";
// "Register now" on the (static) event pages: signed-in visitors go straight to this event in their
// event selection; everyone else to signup, and from there back to this event. Sending signed-in people
// to signup looked like a logout.
import { useEffect, useState } from "react";
import Link from "next/link";

export function RegisterLink({ slug, className, style, children }: { slug?: string; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    fetch("/api/session").then((r) => r.json()).then((s) => setSignedIn(!!s.authenticated)).catch(() => {});
  }, []);
  const target = `/events-selection${slug ? `#${slug}` : ""}`;
  return <Link href={signedIn ? target : `/auth/signup?next=${encodeURIComponent(target)}`} className={className} style={style}>{children}</Link>;
}
