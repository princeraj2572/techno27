"use client";
// Phone/tablet cart, delivery-app style: a floating "N added · View cart" pill; tapping it slides up a sheet
// with the items, the bill and one big Register button. Desktop keeps the sidebar cart on the page.
import { useEffect, useRef, useState } from "react";
import { ChevronRight, ShoppingBag, Trash2, X } from "lucide-react";
import { display } from "@/components/indie";

export type CartLine = { id: string; name: string; detail: string };
export type BillLine = { label: string; value: string; strong?: boolean };

export function PhoneCart({ items, bill, note, pillPrice, registerLabel, busy, onRemove, onRegister }: {
  items: CartLine[];
  bill: BillLine[];
  note?: string;
  pillPrice: string | null; // "+₹101", "₹298", "Free"
  registerLabel: string;
  busy: boolean;
  onRemove: (id: string) => void;
  onRegister: () => void;
}) {
  const [open, setOpen] = useState(false);
  const pillRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const has = items.length > 0;
  const isOpen = open && has; // emptying the cart (or registering) closes the sheet
  useEffect(() => { if (!has) setOpen(false); }, [has]); // ...and the next Add shows the pill, not the sheet

  useEffect(() => {
    if (!isOpen) return;
    const pill = pillRef.current;
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the page behind shouldn't scroll under the sheet
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", onKey); pill?.focus({ preventScroll: true }); };
  }, [isOpen]);

  // Opening (the person decided) gets a drawer curve; closing (the system answering) is quicker.
  const ease = `${isOpen ? "duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]" : "duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"} motion-reduce:transition-none`;
  const pillEase = "duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

  // Drag the top of the sheet down to close it: far enough, or a quick flick. Upward drags meet resistance.
  const sheetRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; t: number; id: number } | null>(null);
  const dy = useRef(0);
  const onDown = (e: React.PointerEvent) => {
    if (drag.current || (e.target as HTMLElement).closest("button")) return; // one finger at a time; the X stays a button
    drag.current = { y: e.clientY, t: performance.now(), id: e.pointerId };
    dy.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (sheetRef.current) sheetRef.current.style.transition = "none";
  };
  const onMove = (e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId || !sheetRef.current) return;
    const d = e.clientY - drag.current.y;
    dy.current = d < 0 ? d * 0.15 : d;
    sheetRef.current.style.transform = `translateY(${dy.current}px)`;
  };
  const onUp = (e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId || !sheetRef.current) return;
    const velocity = dy.current / (performance.now() - drag.current.t);
    drag.current = null;
    sheetRef.current.style.transition = "";
    sheetRef.current.style.transform = "";
    if (dy.current > 120 || velocity > 0.11) setOpen(false);
  };

  return (
    <div className="lg:hidden">
      {/* Floating pill */}
      <button
        ref={pillRef}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        tabIndex={has && !isOpen ? 0 : -1}
        aria-hidden={!has || isOpen}
        className={`fixed inset-x-3 bottom-[calc(var(--tabbar-h,4.25rem)+0.75rem)] z-40 flex min-h-14 items-center gap-3 rounded-2xl border-[3px] border-[#1c1812] bg-[#0f6b63] px-4 text-left text-white shadow-[0_5px_0_#1c1812] transition-[translate,opacity] active:translate-y-0.5 md:bottom-4 ${pillEase} ${has && !isOpen ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[150%] opacity-0"}`}
      >
        <span key={items.length} className="cart-bump grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f5c928] font-extrabold text-[#1c1812]">{items.length}</span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block font-extrabold">{items.length} event{items.length === 1 ? "" : "s"} added</span>
          {pillPrice && <span className="block text-sm text-white/80">{pillPrice}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-0.5 font-extrabold uppercase tracking-wide">View cart <ChevronRight className="h-5 w-5" /></span>
      </button>

      {/* Backdrop */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-[60] bg-black/60 transition-opacity ${ease} ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      {/* Sheet */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Your cart"
        inert={!isOpen}
        className={`fixed inset-x-0 bottom-0 z-[61] flex max-h-[85dvh] flex-col rounded-t-3xl border-t-[3px] border-[#1c1812] bg-[#f6efdf] transition-transform ${ease} ${isOpen ? "translate-y-0" : "translate-y-full"}`}
      >
        <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} className="touch-none select-none px-5 pb-3 pt-2.5">
          <div aria-hidden className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-[#1c1812]/25" />
          <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-[#1c1812]" />
          <h2 className={`flex-1 text-2xl text-[#1c1812] ${display.className}`}>Your cart</h2>
          <button ref={closeRef} onClick={() => setOpen(false)} aria-label="Close cart" className="grid h-11 w-11 place-items-center rounded-full bg-white text-[#1c1812] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]">
            <X className="h-5 w-5" />
          </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-4">
          <ul className="divide-y divide-black/10 overflow-hidden rounded-2xl border-2 border-[#1c1812] bg-white">
            {items.map((it) => (
              <li key={it.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[#1c1812]">{it.name}</p>
                  <p className="text-sm text-black/55">{it.detail}</p>
                </div>
                <button onClick={() => onRemove(it.id)} aria-label={`Remove ${it.name}`} className="flex min-h-11 shrink-0 items-center gap-1 rounded-full border-2 border-[#1c1812]/20 px-3 text-sm font-bold text-[#a33517] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]">
                  <Trash2 className="h-4 w-4" /> Remove
                </button>
              </li>
            ))}
          </ul>

          {bill.length > 0 && (
            <section aria-label="Bill details" className="rounded-2xl border-2 border-[#1c1812] bg-white px-4 py-3">
              <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-black/50">Bill details</p>
              {bill.map((b) => (
                <p key={b.label} className={`flex items-baseline justify-between py-1 ${b.strong ? "mt-1 border-t-2 border-dashed border-black/15 pt-2 text-lg font-extrabold text-[#1c1812]" : "text-sm text-black/70"}`}>
                  <span>{b.label}</span><span>{b.value}</span>
                </p>
              ))}
              {note && <p className="mt-1 text-xs text-black/55">{note}</p>}
            </section>
          )}
        </div>

        <div className="border-t-2 border-[#1c1812]/15 bg-[#f6efdf] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button onClick={onRegister} disabled={busy || !has} className="min-h-14 w-full rounded-2xl border-[3px] border-[#1c1812] bg-[#0f6b63] font-extrabold uppercase tracking-wider text-white shadow-[0_4px_0_#1c1812] transition-transform duration-150 active:translate-y-0.5 disabled:opacity-50">
            {busy ? "Registering…" : registerLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
