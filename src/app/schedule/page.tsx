import { SCHEDULE } from "@/data/schedule";
import { DeparturesBoard } from "@/components/events/departures-board";
import { PageShell, body, serif } from "@/components/indie";

export const metadata = { title: "Schedule | Techno-aiMBiAtion 2027" };

export default function SchedulePage() {
  return (
    <PageShell>
      {/* the whole page on the home hero's mustard, in its ink / orange / teal */}
      <section className={`bg-[#f2b31c] ${body.className}`}>
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-12 sm:px-6">
          <h1 className={`text-5xl leading-[0.95] text-[#1c1812] sm:text-7xl ${serif.className}`} style={{ textShadow: "3px 3px 0 #ef5a1c" }}>
            Schedule
          </h1>
          <p className="mb-10 mt-3 text-2xl font-bold uppercase text-[#0e5b57] sm:text-3xl">All lines · All stations</p>
          <DeparturesBoard days={SCHEDULE} theme="tricolourFlap" />
        </div>
      </section>
    </PageShell>
  );
}
