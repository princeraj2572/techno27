"use client";
// Phones, public pages. At the top of a page there is no bar: logo, search and ☰ float on the page's own
// colour (the landing page shows only ☰; its hero already has the big logo). Scrolling down tucks them away;
// scrolling up brings the same controls back. ☰ (or the search field) opens a full-screen "poster" in the
// page's colour: search on top, every page in big type, the account at the bottom. Typing turns the poster
// into results from every page, fest event and competition. Dashboard pages hide all this (globals.css).
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, Search, X } from "lucide-react";
import { MobileAccount } from "@/components/layout/user-dropdown";
import { display } from "@/components/indie";
import { cn } from "@/lib/utils";
import type { SearchItem } from "./search-index";

type User = { fullName: string; email: string; role: string } | null | undefined;

const LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Events", href: "/events" },
  { label: "Schedule", href: "/schedule" },
  { label: "Junoon '27", href: "/junoon" },
  { label: "Creatorverse", href: "/creatorverse" },
  { label: "Gallery", href: "/gallery" },
  { label: "Sponsors", href: "/sponsors" },
  { label: "Contact", href: "/contact" },
];

// The poster takes the colour of the page it opens on; light ones get dark text.
const POSTER: Record<string, { bg: string; light?: boolean }> = {
  "": { bg: "#f0b520", light: true },
  about: { bg: "#3a0b12" },
  events: { bg: "#6e1215" },
  schedule: { bg: "#4a0e15" },
  junoon: { bg: "#120a1c" },
  creatorverse: { bg: "#ff2a77", light: true },
  gallery: { bg: "#7a1220" },
  sponsors: { bg: "#a90f1b" },
  contact: { bg: "#0f4e49" },
};
const DEFAULT_POSTER = { bg: "#1c1812" };

// Signed-in areas (the dashboards): the same bar and menu, without search.
const DASHBOARD = ["/dashboard", "/events-selection", "/team-details", "/admin", "/dev", "/event-manager"];

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
const EASE = "ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";
const GLASS = "border-2 border-[#f3e8cf]/50 bg-[#1c1812]/55 text-[#f3e8cf] backdrop-blur-md";
const SOLID = "bg-[#1c1812] text-[#f5c928] shadow-[0_3px_0_rgba(0,0,0,0.25)]"; // dashboards: light cream pages, where glass turns grey

function Highlight({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q.trim().toLowerCase());
  if (!q.trim() || i < 0) return <>{text}</>;
  const n = q.trim().length;
  return <>{text.slice(0, i)}<mark className="rounded-sm bg-[#f5c928] px-0.5 text-[#1c1812]">{text.slice(i, i + n)}</mark>{text.slice(i + n)}</>;
}

export function MobileMenu({ pathname, user, tucked }: { pathname: string; user: User; tucked: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [index, setIndex] = useState<null | { search: (q: string) => SearchItem[] }>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  // The poster grows as a circle out of the ☰ button and shrinks back into it.
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const [gutter, setGutter] = useState(0); // scrollbar width that vanishes when scrolling locks (desktop browsers)
  const [reduce, setReduce] = useState(false);
  useEffect(() => setReduce(matchMedia("(prefers-reduced-motion: reduce)").matches), []);

  const isHome = pathname === "/";
  const isDash = DASHBOARD.some((d) => pathname.startsWith(d));
  // The search button shows where people look for a competition; elsewhere search is inside the ☰ menu.
  const barSearch = ["/events", "/schedule"].some((p) => pathname.startsWith(p));
  const seg = pathname.split("/")[1] ?? "";
  const poster = POSTER[seg] ?? DEFAULT_POSTER;
  const ink = poster.light ? "#1c1812" : "#f3e8cf";

  // close on navigation
  useEffect(() => { setOpen(false); setQ(""); }, [pathname]);

  const show = (focusSearch: boolean) => {
    const r = menuBtn.current?.getBoundingClientRect();
    if (r) setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    setGutter(innerWidth - document.documentElement.clientWidth);
    setOpen(true);
    import("./search-index").then((m) => setIndex({ search: m.search })).catch(() => {});
    if (focusSearch) setTimeout(() => inputRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (!open) return;
    const btn = menuBtn.current;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", onKey); btn?.focus({ preventScroll: true }); };
  }, [open]);

  const results = useMemo(() => (index && q.trim() ? index.search(q) : []), [index, q]);
  const groups = (["Competitions", "Events", "Pages"] as const).map((k) => ({ k, items: results.filter((r) => r.kind === k) })).filter((g) => g.items.length);

  const junoon = pathname.startsWith("/junoon"); // Junoon has its own ticker along the top
  const offsetTop = junoon ? "top-[calc(2rem+10px)]" : "top-[max(10px,env(safe-area-inset-top))]";
  const hideWhenOpen = cn("transition-opacity duration-150", open && "pointer-events-none opacity-0"); // the poster shows its own logo

  return (
    <div className="mnav2 min-[768px]:hidden">
      {/* the bar: the same floating controls at every scroll position, tucked away while scrolling down */}
      <div
        className={cn(
          "fixed left-3 z-[70] flex h-11 items-center gap-2 transition-[translate,opacity] duration-300",
          EASE,
          offsetTop,
          tucked && !open ? "pointer-events-none -translate-y-[calc(100%+24px)] opacity-0" : "translate-y-0 opacity-100",
        )}
        style={{ right: `calc(0.75rem + ${open ? gutter : 0}px)` }}
      >
        {!isHome && (
          <Link href="/" aria-label="Techno-aiMBiAtion 2027, home" tabIndex={open ? -1 : undefined} className={cn("grid h-11 shrink-0 place-items-center rounded-full px-3", isDash ? SOLID : GLASS, hideWhenOpen)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/logo.webp" alt="" className="h-7 w-auto" />
          </Link>
        )}

        {!barSearch ? (
          <span className="flex-1" />
        ) : (
          <button type="button" onClick={() => show(true)} tabIndex={open ? -1 : undefined} className={cn("flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full px-4 text-left text-[15px] font-semibold", GLASS, hideWhenOpen)}>
            <Search className="h-[18px] w-[18px] shrink-0" /> <span className="truncate">Search events…</span>
          </button>
        )}

        <button
          ref={menuBtn}
          type="button"
          onClick={() => (open ? setOpen(false) : show(false))}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="poster-menu"
          className={cn(
            "grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform duration-150 active:scale-[0.97]",
            isHome ? "bg-[#1c1812] text-[#f5c928] shadow-[0_0_0_2px_#f5c928,0_4px_0_#000]" : isDash ? SOLID : GLASS,
          )}
        >
          {/* ☰ turns into ✕ in place */}
          <Menu className={cn("h-[22px] w-[22px] transition-[opacity,rotate,scale] duration-200 [grid-area:1/1]", EASE, open && "rotate-90 scale-50 opacity-0")} strokeWidth={2.25} />
          <X className={cn("h-[22px] w-[22px] transition-[opacity,rotate,scale] duration-200 [grid-area:1/1]", EASE, !open && "-rotate-90 scale-50 opacity-0")} strokeWidth={2.25} />
        </button>
      </div>

      {/* the poster */}
      <div
        id="poster-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
        className={cn(
          "fixed inset-0 z-[60] flex flex-col overflow-y-auto overscroll-contain px-5 pb-6",
          junoon ? "pt-[calc(2rem+10px)]" : "pt-[max(10px,env(safe-area-inset-top))]",
          !open && "pointer-events-none",
          reduce && cn("transition-opacity duration-200", !open && "opacity-0"),
        )}
        style={{
          background: poster.bg,
          color: ink,
          ...(reduce ? {} : {
            clipPath: `circle(${open ? "150vmax" : "0px"} at ${origin.x}px ${origin.y}px)`,
            transition: `clip-path ${open ? 340 : 220}ms cubic-bezier(0.23, 1, 0.32, 1)`,
          }),
        }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "url(/images/home/desi-wallpaper.webp)", backgroundSize: "320px" }} />

        {/* same row as the bar: the logo sits where the bar's logo was; the bar's ☰, now ✕, stays on top */}
        <div className="relative -mx-2 flex h-11 shrink-0 items-center">
          <Link href="/" aria-label="Techno-aiMBiAtion 2027, home" onClick={() => setOpen(false)} className="grid h-11 place-items-center rounded-full px-3" style={{ background: poster.light ? "rgba(28,24,18,.12)" : "rgba(243,232,207,.14)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/logo.webp" alt="" className="h-7 w-auto" />
          </Link>
        </div>

        {!isDash && <label className="relative mt-4 flex h-[52px] shrink-0 items-center gap-2.5 rounded-full border-[3px] border-[#1c1812] bg-[#f3e8cf] px-4 text-[#1c1812] shadow-[0_4px_0_#1c1812]">
          <Search className="h-5 w-5 shrink-0 text-[#6f6553]" />
          <span className="sr-only">Search events, schedule and pages</span>
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search events, schedule…"
            className="h-full w-full min-w-0 bg-transparent text-base font-semibold outline-none placeholder:text-[#6f6553] [&::-webkit-search-cancel-button]:appearance-none"
          />
          {q && <button type="button" onClick={() => { setQ(""); inputRef.current?.focus(); }} aria-label="Clear search" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#6f6553]"><X className="h-4 w-4" /></button>}
        </label>}

        {!isDash && q.trim() ? (
          <div className="relative mt-4" aria-live="polite">
            {!index ? (
              <p className="py-6 text-center opacity-75">Searching…</p>
            ) : groups.length === 0 ? (
              <p className="py-6 text-center opacity-85">Nothing matches &ldquo;{q.trim()}&rdquo;. Try a competition, like Robo War or Codigo.</p>
            ) : (
              groups.map((g) => (
                <section key={g.k} className="mb-3">
                  <h2 className="mb-1 text-xs font-extrabold opacity-70">{g.k}</h2>
                  <ul>
                    {g.items.map((r) => (
                      <li key={r.kind + r.label + r.href}>
                        <Link href={r.href} onClick={() => setOpen(false)} className="flex min-h-14 items-center gap-3 border-b py-2" style={{ borderColor: poster.light ? "rgba(28,24,18,.14)" : "rgba(243,232,207,.14)" }}>
                          <span className="min-w-0 flex-1">
                            <span className="block text-base font-bold"><Highlight text={r.label} q={q} /></span>
                            <span className="block truncate text-[13px] opacity-75">{r.sub}</span>
                          </span>
                          <ArrowUpRight className="h-5 w-5 shrink-0" style={{ color: poster.light ? "#1c1812" : "#f5c928" }} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>
        ) : (
          <nav aria-label="Pages" className="relative mt-5">
            {LINKS.map((l) => {
              const on = isActive(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={on ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={cn("block py-[3px] text-[34px] leading-[1.1]", display.className)}
                  style={poster.light
                    ? { color: on ? "#fff" : "#1c1812", textShadow: on ? "2px 2px 0 #1c1812" : undefined }
                    : { color: on ? "#f5c928" : "#fff", textShadow: "2px 2px 0 #1c1812" }}
                >
                  {l.label}{on && <span aria-hidden className="text-xl"> ←</span>}
                </Link>
              );
            })}
          </nav>
        )}

        {/* account: an ink card, so it reads the same on every poster colour */}
        <div className="relative mt-auto pt-6">
          <div className="rounded-2xl bg-[#1c1812] p-3 text-[#f3e8cf]">
            {user ? (
              <MobileAccount user={user} onNavigate={() => setOpen(false)} />
            ) : (
              <div className="flex gap-2">
                <Link href="/auth/login" onClick={() => setOpen(false)} className="flex min-h-12 flex-1 items-center justify-center rounded-xl border-2 border-[#f3e8cf] text-sm font-extrabold uppercase tracking-wide">Sign in</Link>
                <Link href="/auth/signup" onClick={() => setOpen(false)} className="flex min-h-12 flex-1 items-center justify-center rounded-xl border-2 border-black bg-[#ef5a1c] text-sm font-extrabold uppercase tracking-wide text-black">Register</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
