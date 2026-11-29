export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { loadDevOverview } from "@/features/management/dev-overview";
import { ago, loadActivity } from "@/features/management/activity";
import { display } from "@/components/indie";
import { GoldBackdrop, INK, TicketTitle } from "@/components/indie/gold-poster";
import FestBoard from "./FestBoard";

// The developer's control room: what needs them, every fest's registration status, what changed lately.
export default async function DevDashboardPage() {
  const user = await getUser();
  if (!user || user.role !== "DEV_ADMIN") redirect("/dashboard");

  const [overview, activity] = await Promise.all([loadDevOverview(), loadActivity({ limit: 8 })]);
  const { needs, fests, signupsToday, dbConnected } = overview;
  const firstName = user.fullName.split(" ")[0];

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      {/* header */}
      <div className="relative overflow-hidden rounded-3xl border-[3px] px-5 py-5 sm:px-8" style={{ borderColor: INK, boxShadow: `0 5px 0 ${INK}` }}>
        <GoldBackdrop at="90% 130%" sparkles={false} />
        <div className="relative flex items-center justify-between gap-4">
          <div className="min-w-0">
            <TicketTitle className="text-4xl leading-[1.05] sm:text-5xl">Developer</TicketTitle>
            <p className="mt-2 text-sm font-semibold" style={{ color: INK }}>
              {signupsToday} sign-up{signupsToday === 1 ? "" : "s"} today ·{" "}
              <span className={dbConnected ? "" : "text-[#a1001a]"}>{dbConnected ? "database connected" : "database not connected"}</span>
            </p>
          </div>
          <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border-[3px] bg-[#f3e8cf] text-2xl ${display.className}`} style={{ borderColor: INK, color: INK, boxShadow: `0 4px 0 ${INK}` }}>
            {firstName[0]?.toUpperCase()}
          </div>
        </div>
      </div>

      {/* needs you: only things with something waiting */}
      <section aria-labelledby="needs">
        <h2 id="needs" className={`mb-3 text-xl ${display.className}`}>Needs you</h2>
        {needs.length === 0 ? (
          <p className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] px-4 py-4 text-sm font-semibold text-[#1c1812]/75">
            Nothing waiting. Payments, help questions and event managers are all up to date.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {needs.map((n) => (
              <Link key={n.key} href={n.href} className="card-lift block rounded-2xl border-[3px] border-[#1c1812] bg-[#fde9a8] px-4 py-3 shadow-[0_4px_0_#1c1812]">
                <p className="font-bold text-[#1c1812]">{n.title}</p>
                <p className="mt-0.5 text-sm text-[#1c1812]/75">{n.since ? `Oldest waiting ${ago(n.since)}` : n.detail}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* fest board */}
      <section aria-labelledby="board">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 id="board" className={`text-xl ${display.className}`}>Fest board</h2>
          <Link href="/dev/events" className="text-sm font-semibold text-[#0f6b63] hover:underline">All events</Link>
        </div>
        {fests.length === 0 ? (
          <p className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] px-4 py-4 text-sm text-[#1c1812]/75">
            No events yet. <Link href="/dev/seed" className="font-semibold text-[#0f6b63] underline">Load the fest events</Link> to get started.
          </p>
        ) : (
          <FestBoard fests={fests} />
        )}
      </section>

      {/* recent changes */}
      <section aria-labelledby="recent">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 id="recent" className={`text-xl ${display.className}`}>Recent changes</h2>
          <Link href="/dev/logs" className="text-sm font-semibold text-[#0f6b63] hover:underline">Full log</Link>
        </div>
        {activity.items.length === 0 ? (
          <p className="text-sm text-[#1c1812]/65">No changes recorded yet.</p>
        ) : (
          <ul className="divide-y-2 divide-[#1c1812]/10 overflow-hidden rounded-2xl border-[3px] border-[#1c1812] bg-white shadow-[0_4px_0_#1c1812]">
            {activity.items.map((a) => (
              <li key={a.id} className="flex items-baseline gap-3 px-4 py-2.5 text-sm">
                <p className="min-w-0 flex-1 text-[#1c1812]"><span className="font-bold">{a.who}</span> {a.text}</p>
                <time dateTime={a.when} className="shrink-0 text-xs tabular-nums text-[#1c1812]/65">{ago(a.when)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
