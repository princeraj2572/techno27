"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Ticket, X } from "lucide-react";
import { MobileAccount, UserDropdown } from "@/components/layout/user-dropdown";
import { MobileMenu } from "@/components/layout/mobile-menu";
import useFetch from "@/hooks/use-fetch";
import { getUser } from "@/features/users/user-actions";
import { cn } from "@/lib/utils";
import { sans } from "@/components/home/fonts";

const NAV_LINKS = [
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

// One ink-black bar on every page: it sits cleanly on all the page colours (gold, maroon, teal, pink, crimson).
type NavTheme = { bg: string; ink: string; accent: string; accentInk: string };
const THEME: NavTheme = { bg: "#1c1812", ink: "#f3e8cf", accent: "#f5c928", accentInk: "#1c1812" };
const TEAL_LINKS = ["/creatorverse", "/contact"];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [goingDown, setGoingDown] = useState(false); // phones: the floating controls tuck away while scrolling down

  const { data: user, fn: fetchUser } = useFetch(getUser);

  useEffect(() => {
    fetchUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 10);
      if (Math.abs(y - last) > 6) { setGoingDown(y > last && y > 80); last = y; } // ignore tiny jitters
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const linkCls = (href: string) =>
    cn(
      "rounded-lg border-2 px-3 py-1",
      isActive(pathname, href) ? "border-[#f5c928] bg-[#f5c928] text-[#1c1812]" : "border-transparent text-[var(--nav-ink)] hover:border-[var(--nav-ink)]/60",
      TEAL_LINKS.includes(href) && "!border-[#f3e8cf]/70 bg-[#0e7c7b] text-[#f3e8cf]"
    );

  const theme = THEME;
  const navVars = {
    "--nav-bg": theme.bg, "--nav-ink": theme.ink, "--nav-accent": theme.accent, "--nav-accent-ink": theme.accentInk,
  } as React.CSSProperties;

  const user_ = user && { fullName: user.fullName, email: user.email, role: user.role };

  return (
    <>
    <header
      className={cn(
        "site-nav fixed top-0 left-0 right-0 z-50 text-[var(--nav-ink)] backdrop-blur-md transition-[box-shadow,background-color,border-color,color] duration-500",
        sans.className,
        scrolled && "shadow-[0_6px_18px_rgba(0,0,0,0.3)]"
      )}
      style={{
        ...navVars,
        background: `color-mix(in srgb, var(--nav-bg) ${scrolled ? 92 : 100}%, transparent)`,
      }}
    >
      <nav className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Desktop nav */}
        <div className="hidden min-[1320px]:flex flex-1 items-center justify-center gap-0.5 2xl:gap-2">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn("whitespace-nowrap px-2.5 py-1.5 text-sm 2xl:text-base font-bold uppercase tracking-wide transition", linkCls(link.href))}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Desktop right side */}
        <div className="hidden min-[1320px]:flex items-center gap-3 shrink-0">
          {user_ ? (
            <UserDropdown user={user_} />
          ) : (
            <>
              <Link
                href="/auth/login"
                className={cn("whitespace-nowrap rounded-md border-2 border-[var(--nav-ink)] px-4 py-1 text-sm 2xl:text-base font-bold uppercase tracking-wide text-[var(--nav-ink)] transition hover:bg-[var(--nav-ink)] hover:text-[var(--nav-bg)]")}
              >
                Sign in
              </Link>
              <Link
                href="/auth/signup"
                className="flex items-center gap-1.5 whitespace-nowrap rounded-md border-2 border-black bg-[#ef5a1c] px-4 py-1 text-sm 2xl:text-base font-bold uppercase tracking-wide text-black shadow-[0_0_0_3px_#f3e8cf,4px_5px_0_3px_rgba(0,0,0,0.45)] transition hover:-translate-y-0.5 hover:bg-[#ff7a3d]"
              >
                <Ticket className="h-4 w-4" /> Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="ml-auto min-[1320px]:hidden p-2 text-[var(--nav-accent)] hover:opacity-70"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {/* Mobile menu: always rendered so it can animate both ways; inert while closed. Motion lives in globals.css (.mnav). */}
      <div
        className="mnav-scrim fixed inset-x-0 top-16 h-dvh bg-black/50 min-[1320px]:hidden"
        data-open={mobileOpen || undefined}
        onClick={() => setMobileOpen(false)}
        aria-hidden
      />
      <div
        id="mobile-menu"
        className="mnav fixed inset-x-0 top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b-4 border-[var(--nav-accent)] min-[1320px]:hidden"
        style={{ background: "color-mix(in srgb, var(--nav-bg) 96%, black)" }}
        data-open={mobileOpen || undefined}
        inert={!mobileOpen}
      >
        <div className="px-4 py-4">
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((link, i) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive(pathname, link.href) ? "page" : undefined}
                className={cn("mnav-item block truncate px-2.5 py-3 text-sm min-[380px]:text-[15px] font-bold uppercase tracking-wide", linkCls(link.href))}
                style={{ "--i": i } as React.CSSProperties}
              >
                {link.label}
              </Link>
            ))}
          </div>

            <div className="mnav-item mt-3 flex flex-col gap-2 border-t-2 border-dashed border-[var(--nav-accent)] pt-3" style={{ "--i": NAV_LINKS.length } as React.CSSProperties}>
              {user_ ? (
                <MobileAccount user={user_} onNavigate={() => setMobileOpen(false)} />
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    className="rounded-md border-2 border-[var(--nav-ink)] py-2 text-center text-lg font-bold uppercase tracking-wider text-[var(--nav-ink)] transition hover:bg-[var(--nav-ink)] hover:text-[var(--nav-bg)]"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/auth/signup"
                    className="rounded-md border-2 border-black bg-[#ef5a1c] py-2 text-center text-lg font-bold uppercase tracking-wider text-black shadow-[0_0_0_3px_#f3e8cf]"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
        </div>
      </div>
    </header>
    <MobileMenu pathname={pathname} user={user_} tucked={goingDown} />
    </>
  );
}
