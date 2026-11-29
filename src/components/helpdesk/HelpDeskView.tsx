// Shared help desk view for the dev and management dashboards: Open / Answered tabs, topic filter, inbox.
// Callers check the role first; `base` is the area's help desk path (links stay inside that area).
import Link from "next/link";
import { getHelpQueriesAction } from "@/features/helpdesk/help-actions";
import { HelpQuery } from "@/features/helpdesk/help-query.model";
import { HELP_TOPICS } from "@/features/helpdesk/help-topics";
import { connectToDatabase } from "@/lib/mongodb";
import { TicketTitle } from "@/components/indie/gold-poster";
import HelpInbox from "@/components/helpdesk/HelpInbox";

export default async function HelpDeskView({ base, searchParams }: { base: string; searchParams: Promise<{ tab?: string; topic?: string }> }) {
  const sp = await searchParams;
  const tab = sp.tab === "answered" ? "RESOLVED" : "OPEN";
  const topic = (HELP_TOPICS as readonly string[]).includes(sp.topic ?? "") ? sp.topic! : "";

  await connectToDatabase();
  const [rows, counts] = await Promise.all([
    getHelpQueriesAction(tab, topic || undefined),
    HelpQuery.aggregate<{ _id: { status: string; topic: string }; n: number }>([{ $group: { _id: { status: "$status", topic: "$topic" }, n: { $sum: 1 } } }]),
  ]);
  const count = (status: string, t?: string) => counts.filter((c) => c._id.status === status && (!t || c._id.topic === t)).reduce((n, c) => n + c.n, 0);
  const href = (next: { tab?: string; topic?: string }) => {
    const p = new URLSearchParams(Object.entries({ tab: tab === "RESOLVED" ? "answered" : "", topic, ...next }).filter(([, v]) => v) as [string, string][]);
    return `${base}${p.size ? `?${p}` : ""}`;
  };
  const chip = (on: boolean) => `rounded-full border-2 border-[#1c1812] px-3 py-1 text-sm font-bold transition ${on ? "bg-[#1c1812] text-[#f5c928]" : "bg-white text-[#1c1812] hover:bg-[#f6efdf]"}`;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div>
        <TicketTitle className="mb-2 text-3xl leading-[1.1] sm:text-5xl">Help desk</TicketTitle>
        <p className="text-xs text-[#1c1812]/65">Questions from participants. Replying sends your answer and marks the question answered.</p>
      </div>

      {/* tabs: open first, since those are waiting on someone */}
      <div role="tablist" aria-label="Question status" className="flex border-b-[3px] border-[#1c1812]">
        {([["OPEN", "Open", ""], ["RESOLVED", "Answered", "answered"]] as const).map(([k, label, value]) => {
          const on = tab === k;
          return (
            <Link key={k} role="tab" aria-selected={on} href={href({ tab: value })}
              className={`-mb-[3px] flex items-center gap-2 rounded-t-xl border-[3px] px-4 py-2 text-sm font-bold ${on ? "border-[#1c1812] border-b-[#f6efdf] bg-[#f6efdf] text-[#1c1812]" : "border-transparent text-[#1c1812]/65 hover:text-[#1c1812]"}`}>
              {label}
              <span className={`rounded-full px-2 text-xs tabular-nums ${on ? (k === "OPEN" && count("OPEN") ? "bg-[#c8421f] text-white" : "bg-[#1c1812] text-[#f5c928]") : "bg-[#1c1812]/10"}`}>{count(k)}</span>
            </Link>
          );
        })}
      </div>

      {/* topic filter, with how many of this tab's questions each topic has */}
      <nav aria-label="Filter by topic" className="flex flex-wrap gap-2">
        <Link href={href({ topic: "" })} aria-current={!topic ? "page" : undefined} className={chip(!topic)}>All topics</Link>
        {HELP_TOPICS.map((t) => (
          <Link key={t} href={href({ topic: t })} aria-current={topic === t ? "page" : undefined} className={chip(topic === t)}>
            {t} <span className="font-normal opacity-70">{count(tab, t)}</span>
          </Link>
        ))}
      </nav>

      <HelpInbox rows={rows} />
    </div>
  );
}
