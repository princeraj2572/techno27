"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const STEP_VH = 70; // scroll distance per page flip, in % of the screen height
// Space the site menu takes at the top: 64px, or 0 on desktop where the menu auto-hides (globals.css).
const OFFSET = "var(--public-header-offset, 64px)";
const navOffset = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--public-header-offset")) || 0;
const RIFFLE_MS = 7500; // length of the riffle that plays when you first reach the calendar

// Desk calendar: on wide screens the departments stack in one pinned calendar and each scroll
// step flips the current page up over the rings. Phones keep the normal one-after-another list.
export function DeptCalendar({ ids, names, tints, pages }: { ids: string[]; names: string[]; tints: string[]; pages: ReactNode[] }) {
  const n = pages.length;
  const [desk, setDesk] = useState(false);
  const [current, setCurrent] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px) and (min-height: 560px)");
    const on = () => setDesk(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!desk || !el) return;
    const part = (s: HTMLElement, k: string) => s.querySelector<HTMLElement>(`[data-${k}]`)!;
    // each sheet's parts, looked up once (render runs every animation frame)
    const sheets = Array.from(el.querySelectorAll<HTMLElement>("[data-sheet]"), (s) => ({
      s, card: part(s, "dept"), front: part(s, "front"), back: part(s, "back"), sheen: part(s, "sheen"), shade: part(s, "shade"),
    }));
    const area = el.querySelector<HTMLElement>("[data-area]")!;
    const rings = el.querySelector<HTMLElement>("[data-rings]")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let fit = 1, target = 0, shown = 0, raf = 0;
    // intro: the first time you reach the calendar it riffles from the last page back to page 1
    let introStart = 0, introDone = false;
    // paper feel: the resting page sways with the pointer and its bottom edge lifts as you near it
    let swayT = 0, sway = 0, peekT = 0, peek = 0;

    // shrink pages taller than the space left (minus bottom padding and the card's 8px shadow);
    // one scale for every page, so the stack lines up
    const measure = () => {
      const tallest = Math.max(...sheets.map((x) => x.card.offsetHeight));
      fit = Math.min(1, (area.clientHeight - 28) / tallest);
    };
    const read = () => {
      target = Math.max(0, Math.min(n - 1, (navOffset() - el.getBoundingClientRect().top) / (window.innerHeight * STEP_VH / 100)));
    };
    // How far page i has turned: 0 flat, 1 gone. Normally it turns between 10% and 90% of its scroll step
    // (a short rest on each page), eased in and out like paper. During the riffle `spread` widens each
    // page's turn so several pages are in the air at once, cascading like a real riffled calendar.
    let spread = 1;
    const turn = (p: number, i: number) => {
      const t = Math.max(0, Math.min(1, (p - i - 0.1) / (0.8 * spread)));
      return t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    };
    const render = (p: number) => {
      // rings sit over resting pages, but a page lifting toward you (first half of its turn) covers them
      let ringZ = 2 * n + 2;
      for (let i = 0; i < n; i++) { const e = turn(p, i); if (e > 0 && e < 0.5) { ringZ = 2 * (n - i) - 1; break; } }
      rings.style.zIndex = String(ringZ);
      rings.style.transform = `scale(${fit})`;
      const top = sheets.findIndex((_, i) => turn(p, i) === 0); // the page lying open
      sheets.forEach(({ s, front, back, sheen, shade }, i) => {
        const e = turn(p, i);
        // draw only pages in the air, the open page and the one under it
        s.style.visibility = (e > 0 && e < 1) || i === top || i === top + 1 ? "visible" : "hidden";
        const lift = Math.sin(e * Math.PI); // 0 flat → 1 standing up → 0 over the top
        const hover = i === top ? 1 : 0;
        // swings up toward you and over the rings, showing its plain back, then fades behind
        s.style.transform = `rotateX(${(e * 178 + hover * peek * 12).toFixed(2)}deg) rotateY(${(hover * sway * 2.5).toFixed(2)}deg) translateZ(${(lift * 40).toFixed(1)}px) scale(${fit})`;
        // fade the faces, not the sheet: opacity on the sheet would flatten the 3D and show the front through the back
        const fade = String(e > 0.8 ? Math.max(0, 1 - (e - 0.8) / 0.2) : 1);
        front.style.opacity = fade;
        back.style.opacity = fade;
        sheen.style.opacity = Math.min(1, lift * 0.7 + hover * peek * 0.45).toFixed(3);
        // shadow the page above throws on this one: from a page being turned, or one lifted by the pointer
        const above = i > 0 ? turn(p, i - 1) : 0;
        const turning = above > 0 && above < 1 ? 0.45 * Math.min(1, above * 8) * (1 - above) : 0;
        shade.style.opacity = Math.max(turning, i === top + 1 ? peek * 0.3 : 0).toFixed(3);
      });
    };
    const tick = (now: number) => {
      raf = 0;
      if (!introDone) {
        // not reached yet: wait on the last page, the riffle starts from here
      } else if (introStart) {
        // riffle: a slow, fluid cascade from the last page back to where the scroll is
        const k = Math.min(1, (now - introStart) / RIFFLE_MS);
        const ease = (1 + Math.cos(k * Math.PI)) / 2; // 1 → 0, gentle at both ends
        shown = target + (n - 1 - target) * ease;
        spread = 1 + 2.5 * Math.sin(k * Math.PI); // widest mid-riffle, back to 1 so it lands without a jump
        if (k === 1) { introStart = 0; spread = 1; }
      } else {
        // ease toward the scroll position so wheel steps glide instead of jumping
        const d = target - shown;
        shown = reduce || Math.abs(d) < 0.0005 ? target : shown + d * 0.14;
      }
      sway += (swayT - sway) * 0.12;
      peek += (peekT - peek) * 0.12;
      render(shown);
      setCurrent(Math.min(n - 1, Math.round(introStart || !introDone ? shown : target)));
      const settling = Math.abs(swayT - sway) > 0.002 || Math.abs(peekT - peek) > 0.002;
      if (introStart || (introDone && shown !== target) || settling) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const onScroll = () => {
      read();
      // start the riffle once the calendar is fully on screen (pinned under the navbar), when arriving at the start
      if (!introDone && el.getBoundingClientRect().top <= navOffset() + 1) {
        introDone = true;
        if (!reduce && target < 1) introStart = performance.now();
      }
      kick();
    };
    const onResize = () => { measure(); onScroll(); };
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerType !== "mouse") return;
      const r = area.getBoundingClientRect();
      swayT = ((ev.clientX - r.left) / r.width) * 2 - 1;
      peekT = Math.max(0, ((ev.clientY - r.top) / r.height - 0.5) / 0.5); // lower half lifts the bottom edge
      kick();
    };
    const onLeave = () => { swayT = 0; peekT = 0; kick(); };
    measure();
    read();
    introDone = el.getBoundingClientRect().top <= navOffset() + 1; // loaded already on the calendar: no riffle
    shown = introDone ? target : n - 1; // before the riffle, the pages wait turned over
    render(shown);
    setCurrent(Math.round(shown));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    area.addEventListener("pointermove", onMove);
    area.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", onLeave);
    };
  }, [desk, n]);

  if (!desk) {
    return (
      <>
        {pages.map((page, i) => (
          <div key={ids[i]}>
            <div id={ids[i]} className="scroll-mt-28" />
            {page}
          </div>
        ))}
      </>
    );
  }

  return (
    <div ref={track} className="cal-desk relative" style={{ height: `calc(${(n - 1) * STEP_VH + STEP_VH / 2}vh + 100vh - ${OFFSET})` }}>
      {/* invisible anchors at the scroll position where each page is showing (menu links + "in view" tracking) */}
      {ids.map((id, i) => <div key={id} id={id} aria-hidden className="absolute left-0 h-px w-px" style={{ top: `${i * STEP_VH}vh`, scrollMarginTop: OFFSET }} />)}

      {/* the wall behind the calendar takes a soft shade of the current department's colour */}
      <div
        className="sticky flex flex-col overflow-hidden transition-[background-color] duration-700"
        style={{ top: OFFSET, height: `calc(100vh - ${OFFSET})`, ["--cal-bg" as string]: `color-mix(in srgb, ${tints[current]} 22%, #fff3d6)`, backgroundColor: "var(--cal-bg)", backgroundImage: "radial-gradient(rgba(58,8,8,.12) 1px, transparent 1px)", backgroundSize: "14px 14px" }}
      >
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-6 pb-3 pt-6 text-[#1a0f08]">
          <span className="border-2 border-black bg-[#f5c928] px-2.5 py-0.5 text-sm font-bold tracking-[0.2em] shadow-[2px_2px_0_0_#000] tabular-nums">
            {String(current + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </span>
          <h2 className="text-2xl font-bold sm:text-3xl" aria-live="polite">{names[current]}</h2>
          <span className="ml-auto text-xs font-bold uppercase tracking-[0.3em] opacity-60">Scroll to flip ↓</span>
        </div>

        <div data-area="" className="relative mx-auto w-full max-w-6xl flex-1 px-6 pb-4" style={{ perspective: "2200px" }}>
          {/* the binding: twin wire loops, fixed while pages turn under/over them; same box and scale as a sheet so they meet its holes */}
          <div aria-hidden data-rings="" className="absolute inset-x-6 top-0" style={{ zIndex: 2 * n + 2, transformOrigin: "50% 1rem" }}>
            <Binding>{() => <WireLoop />}</Binding>
          </div>
          {pages.map((page, i) => (
            <div
              key={ids[i]}
              data-sheet=""
              aria-hidden={i !== current}
              className="absolute inset-x-6 top-0 will-change-transform"
              style={{ zIndex: 2 * (n - i), transformOrigin: "50% 1rem", transformStyle: "preserve-3d" }}
            >
              {/* front: the department card, with light/shadow overlays (card box = below the ring strip, inside its 8px shadow) */}
              <div data-front="" className="relative" style={{ backfaceVisibility: "hidden" }}>
                {page}
                {/* punched holes: the wall shows through */}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0">
                  <Binding>{() => <span className="mt-[22px] block h-2 w-[14px] rounded-[3px] shadow-[inset_0_2px_2px_rgba(0,0,0,.55)]" style={{ background: "var(--cal-bg)" }} />}</Binding>
                </div>
                <div aria-hidden data-sheen="" className="pointer-events-none absolute bottom-2 left-0 right-2 top-4 opacity-0" style={{ background: "linear-gradient(180deg, rgba(255,255,255,.45), rgba(255,255,255,0) 35%, rgba(0,0,0,.35))" }} />
                <div aria-hidden data-shade="" className="pointer-events-none absolute bottom-2 left-0 right-2 top-4 opacity-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,.9), rgba(0,0,0,.25) 60%, rgba(0,0,0,0))" }} />
              </div>
              {/* back: plain calendar paper, seen as the page goes over the rings */}
              <div
                aria-hidden
                data-back=""
                className="absolute bottom-2 left-0 right-2 top-4 border-2 border-black"
                style={{
                  transform: "rotateX(180deg)",
                  backfaceVisibility: "hidden",
                  background: "#f3ead6",
                  backgroundImage: "repeating-linear-gradient(180deg, transparent 0 27px, rgba(58,8,8,.08) 27px 28px), linear-gradient(180deg, rgba(0,0,0,.18), transparent 30%)",
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// The binding row: one slot per loop, the same layout for the wires and the holes so they line up.
function Binding({ children }: { children: () => ReactNode }) {
  return (
    <div className="mx-6 flex justify-between">
      {Array.from({ length: 22 }, (_, k) => <div key={k} className={`w-4 ${k % 2 ? "hidden lg:block" : ""}`}>{children()}</div>)}
    </div>
  );
}

// One twin-wire loop: two silver wires rise out of the hole (y≈26), curve over the page's top edge (y=16) and go behind it.
function WireLoop() {
  const wire = (x: number) => `M${x} 27 C${x} 9 ${x + 1} 1 ${x + 4} 1 C${x + 7} 1 ${x + 7} 9 ${x + 6} 16`;
  return (
    <svg viewBox="0 0 16 30" className="block h-[30px] w-4 overflow-visible drop-shadow-[0_1px_1px_rgba(0,0,0,.35)]">
      <defs>
        <linearGradient id="wire" x1="0" x2="1">
          <stop offset="0" stopColor="#6b6b6b" />
          <stop offset=".45" stopColor="#f4f4f4" />
          <stop offset="1" stopColor="#7d7d7d" />
        </linearGradient>
      </defs>
      {[2, 7].map((x) => (
        <g key={x} fill="none" strokeLinecap="round">
          <path d={wire(x)} stroke="#2b2b2b" strokeWidth="3" />
          <path d={wire(x)} stroke="url(#wire)" strokeWidth="1.8" />
        </g>
      ))}
    </svg>
  );
}
