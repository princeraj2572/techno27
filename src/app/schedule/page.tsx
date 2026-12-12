import { SCHEDULE } from "@/data/schedule";
import { OriginalDeparturesBoard } from "@/components/events/departures-board-original";
import { TrainStrip } from "@/components/events/train-strip";
import { Band, PageShell, TicketCta, serif } from "@/components/indie";
import { DesiWallpaper } from "@/components/indie/desi-wallpaper";

export const metadata = {
  title: "Schedule | Techno-aiMBiAtion 2027",
  description: "Day-by-day schedule of Techno-aiMBiAtion 2027, 16–18 February at O.P. Jindal University, Raigarh, with the time and venue of every event.",
};

// The original schedule design (dark departures board, train strip) on the home Schedule section's crimson band, with the official timetable.
export default function SchedulePage() {
  return (
    <PageShell>
      <Band tone="crimson" className="!pt-12" overlay={<DesiWallpaper />}>
        <h1
          className={`text-5xl sm:text-7xl leading-[0.95] text-[#ffd60a] ${serif.className}`}
          style={{ textShadow: "3px 3px 0 #c2410c" }}
        >
          Schedule
        </h1>
        <p className="mt-3 mb-10 text-2xl sm:text-3xl font-bold uppercase text-white">All lines · All stations</p>
        <OriginalDeparturesBoard days={SCHEDULE} />
      </Band>

      <TrainStrip />

      <TicketCta
        title="Plan your fest"
        text="Register now, pick your events and build your team."
        href="/auth/signup"
        label="Register now"
      />
    </PageShell>
  );
}
