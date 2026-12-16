// One look for event status everywhere (participant cart, management and dev lists).
export const STATUS_CHIP: Record<string, { text: string; cls: string }> = {
  REGISTRATION_OPEN:   { text: "Open",       cls: "bg-[#0f6b63] text-white" },
  UPCOMING:            { text: "Opens soon", cls: "bg-[#fde9a8] text-[#1c1812]" },
  DRAFT:               { text: "Draft",      cls: "bg-black/10 text-black/60" },
  EVENT_LIVE:          { text: "Live now",   cls: "bg-[#c8421f] text-white" },
  REGISTRATION_CLOSED: { text: "Closed",     cls: "bg-black/10 text-black/60" },
  TEMPORARILY_CLOSED:  { text: "Paused",     cls: "bg-black/10 text-black/60" },
  COMPLETED:           { text: "Over",       cls: "bg-black/10 text-black/60" },
  CANCELLED:           { text: "Cancelled",  cls: "bg-black/10 text-black/60" },
  ARCHIVED:            { text: "Archived",   cls: "bg-black/10 text-black/60" },
};
export const statusChip = (s: string) => STATUS_CHIP[s] ?? { text: s.replace(/_/g, " "), cls: "bg-black/10 text-black/60" };

// Every status an event can have, in the order an event moves through them.
// `fill`/`ink` are the status colours (same family as the fest board on the dev overview).
export type StatusDef = { status: string; title: string; action?: string; does: string; fill: string; ink: string; confirm?: string };
export const STATUS_STAGES: { name: string; items: StatusDef[] }[] = [
  {
    name: "Getting ready",
    items: [
      { status: "DRAFT", title: "Draft", does: "Being set up. Listed, but nobody can register.", fill: "#e4d6b8", ink: "#1c1812" },
      { status: "UPCOMING", title: "Opens soon", does: "Listed as opening soon. Nobody can register yet.", fill: "#fde9a8", ink: "#1c1812" },
    ],
  },
  {
    name: "Registration",
    items: [
      { status: "REGISTRATION_OPEN", title: "Open", does: "Participants can register and teams can invite members.", fill: "#0f6b63", ink: "#ffffff" },
      { status: "TEMPORARILY_CLOSED", title: "Paused", does: "A short stop. Nobody can register or join a team until you reopen.", fill: "#c8421f", ink: "#ffffff" },
      { status: "REGISTRATION_CLOSED", title: "Closed", does: "Registration is over. Teams are fixed.", fill: "#1c1812", ink: "#f3e8cf",
        confirm: "Close registration? Nobody will be able to register or join a team." },
    ],
  },
  {
    name: "Fest day",
    items: [
      { status: "EVENT_LIVE", title: "Live", does: "The event is running. Participants can still register; event managers check people in.", fill: "#f5c928", ink: "#1c1812" },
      { status: "COMPLETED", title: "Completed", does: "The event is over. Registration and check-in end.", fill: "#8a7f6c", ink: "#ffffff",
        confirm: "Mark as completed? Registration and check-in end." },
    ],
  },
  {
    name: "After the fest",
    items: [
      { status: "ARCHIVED", title: "Archived", does: "Kept for records only.", fill: "#5f574a", ink: "#ffffff",
        confirm: "Archive this event? It stays only for records." },
    ],
  },
];
export const CANCEL_STATUS: StatusDef = { status: "CANCELLED", title: "Cancelled", action: "Cancel event", does: "Participants see it as cancelled. Use only if it won't happen.", fill: "#a1001a", ink: "#ffffff",
  confirm: "Cancel this event? Participants will see it as cancelled." };

export const ALL_STATUSES: StatusDef[] = [...STATUS_STAGES.flatMap((s) => s.items), CANCEL_STATUS];
export const statusDef = (s: string) => ALL_STATUSES.find((d) => d.status === s);

// Participants can register (and teams can change) while registration is open and while the event is live.
export const canRegister = (status: string) => status === "REGISTRATION_OPEN" || status === "EVENT_LIVE";
