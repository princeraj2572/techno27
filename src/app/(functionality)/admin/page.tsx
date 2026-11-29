export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/features/users/user.model";
import { loadDevOverview } from "@/features/management/dev-overview";
import { ago } from "@/features/management/activity";
import { display } from "@/components/indie";
import { GoldBackdrop, INK, TicketTitle } from "@/components/indie/gold-poster";
import FestBoard from "../dev/FestBoard";

// Management's view of the fest: what needs them, who has signed up, and where every fest stands.
// Same layout as the developer overview; the fest board is read-only here (only developers change status).
export default async function AdminDashboardPage() {
  const user = await getUser();
  if (!user || !["DEV_ADMIN", "MANAGEMENT_ADMIN"].includes(user.role)) redirect("/dashboard");

  await connectToDatabase();
  const [overview, total, internal, external] = await Promise.all([
    loadDevOverview("admin"),
    User.countDocuments({ role: { $in: ["INTERNAL_USER", "EXTERNAL_USER"] } }),
    User.countDocuments({ role: "INTERNAL_USER" }),
    User.countDocuments({ role: "EXTERNAL_USER" }),
  ]);
  const { needs, fests, signupsToday } = overview;
  const open = fests.reduce((n, f) => n + f.events.filter((e) => e.status === "REGISTRATION_OPEN").length, 0);
  const live = fests.reduce((n, f) => n + f.events.filter((e) => e.status === "EVENT_LIVE").length, 0);
  const firstName = user.fullName.split(" ")[0];

  const people = [
    { label: "Participants", value: total, href: "/admin/participants", tint: "bg-[#1c1812] text-[#f3e8cf]" },
    { label: "OPJU", value: internal, href: "/admin/participants?type=internal", tint: "bg-[#fde9a8] text-[#1c1812]" },
    { label: "External", value: external, href: "/admin/participants?type=external", tint: "bg-[#c8421f] text-white" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      {/* header */}
      <div className="relative overflow-hidden rounded-3xl border-[3px] px-5 py-5 sm:px-8" style={{ borderColor: INK, boxShadow: `0 5px 0 ${INK}` }}>
        <GoldBackdrop at="90% 130%" sparkles={false} />
        <div className="relative flex items-center justify-between gap-4">
          <div className="min-w-0">
            <TicketTitle className="text-4xl leading-[1.05] sm:text-5xl">Management</TicketTitle>
            <p className="mt-2 text-sm font-semibold" style={{ color: INK }}>
              {signupsToday} sign-up{signupsToday === 1 ? "" : "s"} today · {open} event{open === 1 ? "" : "s"} open{live ? ` · ${live} live now` : ""}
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
            Nothing waiting. Help questions and event managers are all up to date.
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

      {/* who has signed up */}
      <section aria-labelledby="people">
        <h2 id="people" className={`mb-3 text-xl ${display.className}`}>Participants</h2>
        <div className="grid grid-cols-3 gap-3">
          {people.map((p) => (
            <Link key={p.label} href={p.href} className={`card-lift rounded-2xl border-[3px] border-[#1c1812] p-4 shadow-[0_4px_0_#1c1812] ${p.tint}`}>
              <p className="text-sm font-semibold">{p.label}</p>
              <p className={`mt-1 text-3xl leading-none tabular-nums sm:text-4xl ${display.className}`}>{p.value}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* where every fest stands (read-only) */}
      <section aria-labelledby="board">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 id="board" className={`text-xl ${display.className}`}>Fest board</h2>
          <Link href="/admin/events" className="text-sm font-semibold text-[#0f6b63] hover:underline">All events</Link>
        </div>
        {fests.length === 0 ? (
          <p className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] px-4 py-4 text-sm text-[#1c1812]/75">No events yet. The developer team loads them.</p>
        ) : (
          <FestBoard fests={fests} readOnly eventHref={(id) => `/admin/events/${id}`} />
        )}
        <p className="mt-2 text-xs text-[#1c1812]/65">Registration is opened and closed by the developer team.</p>
      </section>
    </div>
  );
}
