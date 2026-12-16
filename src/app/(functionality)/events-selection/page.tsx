"use client";
// Browse events as a cart: competitions are grouped under their fest event; add any open ones to the
// cart, register them in one go, and unregister from the ones you're in.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, ChevronDown, Plus, ShoppingBag, Trash2, Users, X } from "lucide-react";
import AppShell from "@/components/layout/app-shell";
import { display } from "@/components/indie";
import { CARD_UI, INSET } from "@/components/indie/gold-poster";
import { ALL_EVENTS } from "@/features/events/data/all-events";
import { calculatePayAmount, MAX_PAYMENT } from "@/features/payments/payment-constants";
import { canRegister, statusChip } from "@/features/events/status-ui";
import { PhoneCart, type BillLine } from "./phone-cart";
import {
  getAllEventsAction, getMyRegistrationsAction, submitEventsAction, unregisterFromEventAction,
} from "@/features/events/event-actions";

type Ev = { _id: string; name: string; status: string; teamSize?: number; mainEvent?: string; category?: string };
type Reg = { eventId: string; teamId: string; isLeader: boolean; members: number };
type Fest = { key: string; hasPage: boolean; name: string; tagline?: string; category?: string; prize: string; events: Ev[] };

const CART_KEY = "trx27-cart";
// "Kalakriti: Rangoli" -> "Rangoli" inside the Kalakriti group
const shortName = (ev: Ev, fest: string) => (ev.name.startsWith(fest + ": ") ? ev.name.slice(fest.length + 2) : ev.name);

function readCart(): string[] {
  try { return JSON.parse(localStorage.getItem(CART_KEY) ?? "[]"); } catch { return []; }
}

export default function EventsSelectionPage() {
  const [events, setEvents] = useState<Ev[]>([]);
  const [regs, setRegs] = useState<Reg[]>([]);
  const [role, setRole] = useState("");
  const [max, setMax] = useState<number | null>(null);
  const [paid, setPaid] = useState(0); // external participants: confirmed payments, for the warning before leaving
  const [cart, setCart] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false); // don't overwrite the saved cart before it is read
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null); // eventId awaiting unregister confirm
  const [managing, setManaging] = useState<string | null>(null); // eventId whose "Registered" options are open
  const [msg, setMsg] = useState<{ ok: boolean; text: string; next?: { href: string; label: string }[] } | null>(null);
  const msgRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState("All"); // category chip, or "Mine"

  const load = useCallback(async () => {
    const [all, mine] = await Promise.all([getAllEventsAction(), getMyRegistrationsAction()]);
    setEvents(all); setRegs(mine.registrations); setRole(mine.role); setMax(mine.maxFestEvents); setPaid(mine.paid ?? 0);
    return { all: all as Ev[], mine };
  }, []);

  useEffect(() => {
    load()
      .then(({ all, mine }) => {
        // keep only cart items that are still open and not already registered
        const open = new Set(all.filter((e) => canRegister(e.status)).map((e) => e._id));
        const reg = new Set(mine.registrations.map((r) => r.eventId));
        setCart(readCart().filter((id) => open.has(id) && !reg.has(id)));
        setHydrated(true);
      })
      .catch(() => setMsg({ ok: false, text: "Couldn't load events. Refresh to try again." }))
      .finally(() => setLoading(false));
  }, [load]);

  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* private mode */ }
  }, [cart, hydrated]);

  // arriving from an event page (/events-selection#techlab): jump to that event once the list is rendered
  useEffect(() => {
    if (!loading && location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }, [loading]);

  useEffect(() => { if (msg) msgRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [msg]);

  const byId = useMemo(() => new Map(events.map((e) => [e._id, e])), [events]);
  const festOf = useCallback((id: string) => { const e = byId.get(id); return e?.mainEvent || id; }, [byId]);
  const regIds = useMemo(() => new Set(regs.map((r) => r.eventId)), [regs]);

  // Group in website order; events without a fest (made by hand) form their own group at the end.
  const fests: Fest[] = useMemo(() => {
    const groups = ALL_EVENTS.map((f) => ({ key: f.slug, hasPage: true, name: f.name, tagline: f.tagline, category: f.category, prize: f.prize, events: events.filter((e) => e.mainEvent === f.slug) }));
    const loose = events.filter((e) => !e.mainEvent || !ALL_EVENTS.some((f) => f.slug === e.mainEvent)).map((e) => ({ key: e._id, hasPage: false, name: e.name, category: e.category, prize: "", events: [e] }));
    return [...groups, ...loose].filter((g) => g.events.length);
  }, [events]);

  const usedFests = useMemo(() => new Set([...regs.map((r) => festOf(r.eventId)), ...cart.map(festOf)]), [regs, cart, festOf]);
  const atCap = max !== null && usedFests.size >= max;
  const chips = useMemo(() => ["All", ...new Set(fests.map((f) => f.category).filter(Boolean) as string[]), "Mine"], [fests]);
  const shown = useMemo(() => fests.filter((f) =>
    filter === "All" ? true : filter === "Mine" ? f.events.some((e) => regIds.has(e._id) || cart.includes(e._id)) : f.category === filter,
  ), [fests, filter, regIds, cart]);
  const canAdd = (id: string) => !atCap || usedFests.has(festOf(id));

  // Fee estimate for external participants: every event they're in (leading or not) plus the cart.
  // Shown as "+₹x" (what the cart adds) beside the new total, so one event never looks like it costs ₹499.
  const feeFor = useCallback((ids: string[]) => {
    const solo = ids.filter((id) => (byId.get(id)?.teamSize ?? 1) <= 1).length;
    return calculatePayAmount(solo, ids.length - solo);
  }, [byId]);
  const fee = useMemo(() => (role === "EXTERNAL_USER" ? feeFor([...regs.map((r) => r.eventId), ...cart]) : null), [role, regs, cart, feeFor]);
  const added = useMemo(() => (fee === null ? 0 : fee - feeFor(regs.map((r) => r.eventId))), [fee, regs, feeFor]);
  const plural = (n: number) => `${n} event${n === 1 ? "" : "s"}`;
  const bill: BillLine[] = fee !== null
    ? [
        ...(regs.length ? [{ label: `Already registered (${plural(regs.length)})`, value: `₹${fee - added}` }, { label: `This cart (${plural(cart.length)})`, value: `+₹${added}` }] : []),
        { label: regs.length ? "Total fee" : `Fee for ${plural(cart.length)}`, value: `₹${fee}`, strong: true },
      ]
    : role === "INTERNAL_USER" ? [{ label: "Registration fee", value: "Free", strong: true }] : [];

  const toggle = (id: string) => {
    setMsg(null);
    setCart((c) => (c.includes(id) ? c.filter((x) => x !== id) : canAdd(id) ? [...c, id] : c));
  };

  const register = async () => {
    if (!cart.length) return;
    setBusy(true); setMsg(null);
    try {
      const res = await submitEventsAction({ eventIds: cart });
      if (!res.success) { setMsg({ ok: false, text: res.error }); return; }
      const n = cart.length;
      const teams = cart.filter((id) => (byId.get(id)?.teamSize ?? 1) > 1).length;
      setCart([]);
      await load();
      // tell them what is left to do, as buttons
      const next = [
        ...(teams ? [{ href: "/team-details", label: "Invite teammates" }] : []),
        ...(role === "EXTERNAL_USER" ? [{ href: "/dashboard/payment", label: "Pay your fee" }] : []),
      ];
      setMsg({ ok: true, text: `You're registered for ${n} event${n > 1 ? "s" : ""}.${teams ? ` ${teams > 1 ? `${teams} are team events` : "One is a team event"}: invite your teammates next.` : ""}`, next });
    } catch {
      setMsg({ ok: false, text: "We couldn't reach the server. Check your internet and try again." });
    } finally { setBusy(false); }
  };

  const unregister = async (id: string) => {
    setBusy(true); setMsg(null);
    const res = await unregisterFromEventAction(id).catch(() => ({ ok: false, error: "Something went wrong." }));
    setConfirming(null);
    if (res.ok) {
      setManaging(null);
      await load();
      const out = res as { newLeader?: string; overpaid?: number };
      setMsg({ ok: true, text: [
        `Unregistered from ${byId.get(id)?.name ?? "the event"}.`,
        out.newLeader ? `${out.newLeader} now leads the team.` : "",
        out.overpaid ? `You've now paid ₹${out.overpaid} more than you owe. Ask the help desk about a refund.` : "",
      ].filter(Boolean).join(" ") });
    }
    else setMsg({ ok: false, text: res.error ?? "Couldn't unregister." });
    setBusy(false);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-16">
        <div className="h-10 w-48 animate-pulse rounded-xl bg-[#1c1812]/15" />
        {[1, 2, 3].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-[#1c1812]/10" />)}
      </div>
    );
  }

  const cartEvents = cart.map((id) => byId.get(id)).filter(Boolean) as Ev[];

  const registerLabel = `Register ${plural(cart.length)}${fee !== null ? ` · ₹${regs.length ? added : fee}` : role === "INTERNAL_USER" ? " · Free" : ""}`;

  const CartBody = (
    <>
      {cartEvents.length === 0 ? (
        <p className="py-4 text-center text-sm text-black/60">Add open competitions to register for them together.</p>
      ) : (
        <ul className="space-y-2">
          {cartEvents.map((e) => (
            <li key={e._id} className={`${INSET} flex items-center gap-2 px-3 py-2`}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#1c1812]">{e.name}</p>
                <p className="text-xs text-black/55">{(e.teamSize ?? 1) > 1 ? `Team of up to ${e.teamSize}` : "Solo"}</p>
              </div>
              <button onClick={() => toggle(e._id)} aria-label={`Remove ${e.name}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-black/60 hover:bg-black/10 active:scale-95">
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {cart.length > 0 && bill.length > 0 && (
        <div className="mt-3 text-sm">
          {bill.map((b) => (
            <p key={b.label} className={`flex items-baseline justify-between py-0.5 ${b.strong ? "mt-1 border-t-2 border-dashed border-black/15 pt-2 text-base font-extrabold text-[#1c1812]" : "text-black/70"}`}>
              <span>{b.label}</span><span>{b.value}</span>
            </p>
          ))}
          {fee !== null && <p className="mt-1 text-xs text-black/55">Fees stop at ₹{MAX_PAYMENT}, however many events you join.</p>}
        </div>
      )}
      <button
        onClick={register}
        disabled={!cart.length || busy}
        className="mt-4 w-full rounded-full border-[3px] border-[#1c1812] bg-[#0f6b63] py-3 font-extrabold uppercase tracking-wider text-white shadow-[0_4px_0_#1c1812] transition-transform duration-150 active:translate-y-0.5 disabled:opacity-50"
      >
        {busy ? "Registering…" : cart.length ? registerLabel : "Register"}
      </button>
    </>
  );

  return (
    <>
      <AppShell
        title="Browse events"
        sub="Add competitions to your cart, then register them together."
        icon={<CalendarDays className="h-6 w-6" />}
        crumbs={[{ label: "Home", href: "/" }, { label: "Dashboard", href: "/dashboard" }, { label: "Browse events" }]}
        back={{ href: "/dashboard", label: "Back to dashboard" }}
        width="max-w-6xl"
      >
        {/* Limit */}
        <div className={`${CARD_UI} flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4`}>
          {max !== null ? (
            <>
              <div className="flex items-center gap-3">
                {/* one punch per fest event you can join; filled = used (registered or in the cart) */}
                <div className="flex shrink-0 gap-1" aria-hidden>
                  {Array.from({ length: max }, (_, i) => (
                    <span key={i} className={`h-4 w-4 rounded-full border-2 border-[#1c1812] transition-colors duration-200 ${i < usedFests.size ? "bg-[#0f6b63]" : "bg-[#f3e8cf]"}`} />
                  ))}
                </div>
                <p className="whitespace-nowrap font-bold text-[#1c1812]">{usedFests.size} of {max} fest events</p>
              </div>
              <p className="text-sm text-black/65">Each fest event uses one punch, however many of its competitions you join.</p>
              {atCap && <p className="w-full text-sm font-bold text-[#a33517]">Limit reached: you can still add competitions from fest events you&apos;re already in.</p>}
            </>
          ) : (
            <p className="text-sm text-[#1c1812]"><span className="font-bold">No event limit</span> for your account.</p>
          )}
        </div>

        {msg && (
          <div ref={msgRef} role="status" className={`scroll-mt-24 rounded-2xl border-[3px] border-[#1c1812] px-4 py-3 font-semibold ${msg.ok ? "bg-[#d9f2df] text-[#0d3d1a]" : "bg-[#ffd0d0] text-[#6b0010]"}`}>
            <p>{msg.ok && <CheckCircle2 className="mr-1.5 inline h-4 w-4" />}{msg.text}</p>
            {!!msg.next?.length && (
              <div className="mt-3 flex flex-wrap gap-2">
                {msg.next.map((a) => (
                  <Link key={a.href} href={a.href} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-[#1c1812] bg-white px-4 text-sm font-extrabold uppercase text-[#1c1812] hover:bg-[#f5c928]">
                    {a.label} <ArrowRight className="h-4 w-4" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Jump to a kind of event */}
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Show events">
          {chips.map((c) => (
            <button key={c} onClick={() => setFilter(c)} aria-pressed={filter === c}
              className={`min-h-11 shrink-0 rounded-full border-2 border-[#1c1812] px-4 text-sm font-extrabold uppercase transition-colors ${filter === c ? "bg-[#1c1812] text-[#f3e8cf]" : "bg-white text-[#1c1812] hover:bg-[#fff1c2]"}`}>
              {c === "Mine" ? `My events (${regs.length})` : c}
            </button>
          ))}
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
          {/* Fest events with their competitions */}
          <div className="space-y-5 pb-28 lg:pb-0">
            {shown.map((f) => {
              const inFest = f.events.some((e) => regIds.has(e._id));
              return (
                <section key={f.key} id={f.key} className={`${CARD_UI} scroll-mt-24 overflow-hidden`}>
                  <header className="border-b-2 border-dashed border-black/15 px-5 pb-2 pt-4">
                    <div className="flex items-start gap-3">
                      <h2 className={`min-w-0 flex-1 text-2xl text-[#1c1812] ${display.className}`}>{f.name}</h2>
                      {inFest && <span className="mt-1 shrink-0 rounded-full bg-[#d9f2df] px-2.5 py-0.5 text-xs font-bold text-[#0d3d1a]">You&apos;re in</span>}
                    </div>
                    <p className="mt-1 text-sm text-black/60">
                      {f.events.length > 1 ? `${f.events.length} competitions` : "1 competition"}
                      {/\d/.test(f.prize) ? `, ${f.prize} in prizes` : ", prizes to be announced"}
                      {f.tagline && <span className="block">{f.tagline}</span>}
                    </p>
                    {f.hasPage && (
                      <Link href={`/events/${f.key}?from=selection`} className="-ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-bold text-[#0f6b63] underline-offset-4 hover:underline">
                        Rules and details <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    )}
                  </header>
                  <ul className="divide-y divide-black/10">
                    {f.events.map((e) => {
                      const reg = regs.find((r) => r.eventId === e._id);
                      const inCart = cart.includes(e._id);
                      const open = canRegister(e.status);
                      const st = statusChip(e.status);
                      const blocked = open && !reg && !inCart && !canAdd(e._id);
                      return (
                        <li key={e._id} className={`px-5 py-3 ${inCart ? "bg-[#fff6cc]" : ""}`}>
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-[#1c1812]">{shortName(e, f.name)}</p>
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-black/55">
                                <Users className="h-3.5 w-3.5" /> {(e.teamSize ?? 1) > 1 ? `Team of up to ${e.teamSize}` : "Solo"}
                              </p>
                            </div>
                            {reg ? (
                              // status only; leaving the event lives behind it, not next to it
                              <button
                                onClick={() => { setConfirming(null); setManaging((m) => (m === e._id ? null : e._id)); }}
                                aria-expanded={managing === e._id}
                                className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border-2 border-[#0d3d1a]/20 bg-[#d9f2df] px-3 text-sm font-bold text-[#0d3d1a] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]"
                              >
                                <CheckCircle2 className="h-4 w-4" /> Registered
                                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${managing === e._id ? "rotate-180" : ""}`} />
                              </button>
                            ) : open ? (
                              <button
                                onClick={() => toggle(e._id)}
                                disabled={blocked}
                                title={blocked ? `Limit of ${max} fest events reached` : undefined}
                                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-[3px] border-[#1c1812] px-4 text-sm font-extrabold uppercase transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 ${inCart ? "bg-[#1c1812] text-[#f3e8cf]" : "bg-[#f5c928] text-[#1c1812]"}`}
                              >
                                {inCart ? <><X className="h-4 w-4" /> In cart</> : <><Plus className="h-4 w-4" /> Add</>}
                              </button>
                            ) : (
                              <span className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase ${st.cls}`}>{st.text}</span>
                            )}
                          </div>
                          {managing === e._id && confirming !== e._id && reg && (
                            <div className={`${INSET} mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3`}>
                              <p className="w-full text-sm text-[#1c1812]">
                                {(e.teamSize ?? 1) > 1
                                  ? `${reg.isLeader ? "You lead this team" : "You're in this team"}: ${reg.members} of ${e.teamSize} members.`
                                  : "You're registered for this solo event."}
                              </p>
                              <Link href="/team-details" className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-[#1c1812] bg-white px-4 text-sm font-extrabold text-[#1c1812] hover:bg-[#f5c928]">
                                {(e.teamSize ?? 1) > 1 ? (reg.isLeader ? "Invite teammates" : "View team") : "View in My teams"} <ArrowRight className="h-4 w-4" />
                              </Link>
                              <button onClick={() => setConfirming(e._id)} disabled={busy} className="ml-auto min-h-11 px-1 text-sm font-bold text-[#a33517] underline-offset-4 hover:underline disabled:opacity-50">
                                Unregister
                              </button>
                            </div>
                          )}
                          {confirming === e._id && reg && (
                            <div className={`${INSET} mt-3 flex flex-wrap items-center gap-3 px-4 py-3`}>
                              <p className="flex-1 text-sm text-[#1c1812]">
                                {reg.isLeader && reg.members > 1
                                  ? `You lead this team. If you leave, the next member becomes leader and the team stays registered.`
                                  : reg.isLeader ? "Unregister from this event? Your team will be removed." : "You'll leave this team."}
                                {role === "EXTERNAL_USER" && paid > 0 && (
                                  <span className="mt-1 block font-semibold text-[#a1001a]">
                                    You&apos;ve paid ₹{paid}. Leaving doesn&apos;t refund it automatically: if you end up paying more than you owe, ask the help desk.
                                  </span>
                                )}
                              </p>
                              <button onClick={() => unregister(e._id)} disabled={busy} className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#1c1812] bg-[#c8421f] px-4 py-1.5 text-sm font-extrabold uppercase text-white active:scale-95 disabled:opacity-50">
                                <Trash2 className="h-4 w-4" /> {busy ? "Working…" : "Yes, unregister"}
                              </button>
                              <button onClick={() => setConfirming(null)} className="min-h-11 px-1 text-sm font-bold text-black/60 hover:text-black">Keep my spot</button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
            {fests.length > 0 && shown.length === 0 && (
              <p className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/30 bg-white/60 py-10 text-center text-black/60">
                {filter === "Mine" ? "You haven't registered for anything yet." : "Nothing here."}{" "}
                <button onClick={() => setFilter("All")} className="font-bold text-[#0f6b63] underline">Show all events</button>
              </p>
            )}
            {fests.length === 0 && (
              <p className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/30 bg-white/60 py-16 text-center text-black/60">No events yet. Check back soon.</p>
            )}
          </div>

          {/* Cart: sticky on desktop */}
          <aside className={`${CARD_UI} sticky top-20 hidden p-5 lg:block`}>
            <p className="mb-3 flex items-center gap-2 text-lg font-extrabold text-[#1c1812]"><ShoppingBag className="h-5 w-5" /> Your cart</p>
            {CartBody}
          </aside>
        </div>
      </AppShell>

      {/* Cart on phone/tablet: floating pill + slide-up sheet */}
      <PhoneCart
        items={cartEvents.map((e) => ({ id: e._id, name: e.name, detail: (e.teamSize ?? 1) > 1 ? `Team of up to ${e.teamSize} · invite teammates after registering` : "Solo" }))}
        bill={bill}
        note={fee !== null ? `Fees stop at ₹${MAX_PAYMENT}, however many events you join.` : undefined}
        pillPrice={fee !== null ? (regs.length ? `+₹${added} to your fee` : `₹${fee}`) : role === "INTERNAL_USER" ? "Free" : null}
        registerLabel={registerLabel}
        busy={busy}
        onRemove={toggle}
        onRegister={register}
      />
    </>
  );
}
