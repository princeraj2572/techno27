"use client";

import { useEffect, useRef, useState } from "react";

// Right-side pop-up: a button showing the department in view; tap it for the full list.
export function DeptNav({ items }: { items: { id: string; name: string }[] }) {
  const [active, setActive] = useState<string | null>(null); // null = not in the departments yet, button hidden
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The department in view is the last one whose top has passed a line 30% down the screen.
    const onScroll = () => {
      const line = window.innerHeight * 0.3;
      let cur: string | null = null;
      // looked up each time: the calendar swaps its anchors when switching between phone and desktop layouts
      for (const { id } of items) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= line) cur = id; }
      setActive(cur);
      if (!cur) setOpen(false);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("[aria-current]")?.scrollIntoView({ block: "nearest" });
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    // Tapping outside the list and its button closes it.
    const outside = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", close);
    window.addEventListener("pointerdown", outside);
    return () => { window.removeEventListener("keydown", close); window.removeEventListener("pointerdown", outside); };
  }, [open]);

  const index = items.findIndex((i) => i.id === active);
  const current = items[index];

  return (
    <div ref={wrap} className={`fixed bottom-5 right-4 z-40 flex flex-col items-end gap-2 transition duration-300 ${current ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}>
      {open && (
        <div
          ref={panel}
          id="dept-panel"
          role="dialog"
          aria-label="Departments"
          className="max-h-[60vh] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto border-4 border-white bg-[#1b1464] p-2 shadow-[0_10px_24px_rgba(27,20,100,.35)]"
        >
          <ul>
            {items.map(({ id, name }, i) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={() => setOpen(false)}
                  aria-current={active === id ? "true" : undefined}
                  className={`flex gap-2 px-3 py-2 text-sm font-bold leading-snug transition ${active === id ? "bg-[#ffe100] text-[#1b1464]" : "text-white hover:bg-white/10"}`}
                >
                  <span className="w-5 shrink-0 tabular-nums opacity-60">{String(i + 1).padStart(2, "0")}</span>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="dept-panel"
        tabIndex={current ? 0 : -1}
        className="flex max-w-[min(20rem,calc(100vw-2rem))] items-center gap-2 border-4 border-white bg-[#1b1464] px-4 py-2 text-left text-base font-bold text-[#ffe100] shadow-[0_6px_16px_rgba(27,20,100,.35)] transition hover:-translate-y-0.5"
      >
        <span className="shrink-0 tabular-nums opacity-60">{String(index + 1).padStart(2, "0")}/{items.length}</span>
        <span className="truncate">{current?.name}</span>
        <span aria-hidden className="shrink-0">{open ? "✕" : "☰"}</span>
      </button>
    </div>
  );
}
