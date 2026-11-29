"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { assignEventManager, revokeEventManager } from "@/features/management/management-actions";
import { CalendarDays, CheckSquare, Square, Trash2 } from "lucide-react";
import Link from "next/link";
import { notify, reason } from "@/lib/notify";

interface EventRow { _id: string; name: string; status: string; category?: string; fest: string }

interface Props {
  managerId: string;
  assignmentId: string | null;
  allEvents: EventRow[];
  initialAssignedIds: string[];
}

const STATUS_COLOR: Record<string, string> = {
  REGISTRATION_OPEN:   "text-[#0f6b63]",
  EVENT_LIVE:          "text-[#0f6b63]",
  REGISTRATION_CLOSED: "text-[#8a5a00]",
  COMPLETED:           "text-[#1c1812]/50",
  CANCELLED:           "text-[#a1001a]",
  TEMPORARILY_CLOSED:  "text-[#c8421f]",
  DRAFT:               "text-[#1c1812]/50",
  UPCOMING:            "text-[#1c1812]",
};
const STATUS_LABEL: Record<string, string> = {
  REGISTRATION_OPEN:   "Open",
  EVENT_LIVE:          "Live",
  REGISTRATION_CLOSED: "Closed",
  COMPLETED:           "Completed",
  CANCELLED:           "Cancelled",
  TEMPORARILY_CLOSED:  "Paused",
  DRAFT:               "Draft",
  UPCOMING:            "Upcoming",
};
const DEFAULT_PERMISSIONS = ["participants.read", "checkin.manage", "reports.read"];

export default function AssignForm({ managerId, assignmentId, allEvents, initialAssignedIds }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set(initialAssignedIds));
  const [saving, setSaving] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [hasAssignment, setHasAssignment] = useState(!!assignmentId);
  const [currentAssignmentId, setCurrentAssignmentId] = useState(assignmentId);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) {
        n.delete(id);
      } else {
        n.add(id);
      }
      return n;
    });

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await assignEventManager(managerId, [...selected], DEFAULT_PERMISSIONS);
      setHasAssignment(true);
      setCurrentAssignmentId(result._id);
      notify.success("Access saved", `${selected.size} event${selected.size === 1 ? "" : "s"} assigned.`);
      router.refresh();
    } catch (e: unknown) {
      notify.error("Couldn't save access", reason(e, "Try again."));
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async () => {
    if (!currentAssignmentId) return;
    if (!confirm("Remove all event access for this manager?")) return;
    setRevoking(true);
    try {
      await revokeEventManager(currentAssignmentId);
      setHasAssignment(false);
      setCurrentAssignmentId(null);
      setSelected(new Set());
      notify.success("Access removed", "This manager no longer has any events.");
      router.refresh();
    } catch (e: unknown) {
      notify.error("Couldn't remove access", reason(e, "Try again."));
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="space-y-5">

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className={`rounded-2xl px-4 py-4 ${selected.size > 0 ? "bg-[#1c1812] border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]" : "bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]"}`}>
          <p className={`text-xs font-medium mb-1 ${selected.size > 0 ? "text-white/70" : "text-[#1c1812]/65"}`}>Assigned events</p>
          <p className={`text-3xl font-bold tabular-nums leading-none ${selected.size > 0 ? "text-white" : "text-[#1c1812]/85"}`}>{selected.size}</p>
        </div>
        <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-4 py-4">
          <p className="text-xs font-medium text-[#1c1812]/65 mb-1">Total events</p>
          <p className="text-3xl font-bold tabular-nums leading-none text-[#1c1812]">{allEvents.length}</p>
        </div>
      </div>

      {/* Event checklist */}
      <div className="">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-[#1c1812]/65">Assign events</p>
          <div className="flex gap-2">
            <button onClick={() => setSelected(new Set(allEvents.map((e) => e._id)))} className="text-xs text-[#0f6b63] hover:text-[#0f6b63] font-medium">
              Select all
            </button>
            <span className="text-[#1c1812]/25">·</span>
            <button onClick={() => setSelected(new Set())} className="text-xs text-[#1c1812]/65 hover:text-[#1c1812]/75 font-medium">
              Clear
            </button>
          </div>
        </div>

        {allEvents.length === 0 ? (
          <div className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] py-10 text-center">
            <CalendarDays className="h-7 w-7 mx-auto mb-2 text-[#1c1812]/25" />
            <p className="text-sm text-[#1c1812]/65">No events found.</p>
            <Link href="/dev/seed" className="text-xs text-[#0f6b63] hover:underline mt-1 block tap-target">Seed events</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {[...new Set(allEvents.map((e) => e.fest))].map((fest) => {
              const list = allEvents.filter((e) => e.fest === fest);
              const all = list.every((e) => selected.has(e._id));
              const toggleFest = () => setSelected((prev) => {
                const n = new Set(prev);
                list.forEach((e) => (all ? n.delete(e._id) : n.add(e._id)));
                return n;
              });
              return (
                <fieldset key={fest} className="min-w-0 overflow-hidden rounded-2xl border-[3px] border-[#1c1812] bg-white shadow-[0_4px_0_#1c1812]">
                  <legend className="sr-only">{fest}</legend>
                  <div className="flex items-center justify-between gap-3 border-b-2 border-[#1c1812]/10 bg-[#f6efdf] px-4 py-2">
                    <p className="text-sm font-bold text-[#1c1812]">{fest} <span className="font-normal text-[#1c1812]/65">· {list.filter((e) => selected.has(e._id)).length}/{list.length}</span></p>
                    {list.length > 1 && (
                      <button type="button" onClick={toggleFest} className="text-xs font-semibold text-[#0f6b63] hover:underline">
                        {all ? "Clear fest" : "Select fest"}
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-[#1c1812]/10">
                    {list.map((event) => {
                      const checked = selected.has(event._id);
                      return (
                        <button
                          key={event._id}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => toggle(event._id)}
                          className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${checked ? "bg-[#d9efe9]" : "hover:bg-[#f6efdf]"}`}
                        >
                          {checked ? <CheckSquare className="h-4 w-4 shrink-0 text-[#0f6b63]" /> : <Square className="h-4 w-4 shrink-0 text-[#1c1812]/45" />}
                          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#1c1812]">{event.name}</span>
                          <span className={`shrink-0 text-xs font-medium ${STATUS_COLOR[event.status] ?? "text-[#1c1812]/65"}`}>
                            {STATUS_LABEL[event.status] ?? event.status.replace(/_/g, " ")}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>
        )}
      </div>

      {/* Permissions note */}
      <div className="bg-[#f6efdf] border-2 border-[#1c1812] rounded-xl px-4 py-3">
        <p className="text-xs font-medium text-[#1c1812]/65 mb-1">Default permissions granted</p>
        <div className="flex flex-wrap gap-1.5 mt-1">
          {DEFAULT_PERMISSIONS.map((p) => (
            <code key={p} className="text-[10px] bg-white border border-[#1c1812]/20 text-[#1c1812]/65 px-2 py-0.5 rounded-lg">{p}</code>
          ))}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={saving || allEvents.length === 0}
          className="flex-1 h-10 rounded-xl border-2 border-[#1c1812] shadow-[0_2px_0_#1c1812] bg-[#0f6b63] text-white text-sm font-bold hover:bg-[#0b4f49] disabled:opacity-50 transition-colors"
        >
          {saving ? "Saving..." : `Save assignment (${selected.size} event${selected.size !== 1 ? "s" : ""})`}
        </button>
        {hasAssignment && (
          <button
            onClick={handleRevoke}
            disabled={revoking}
            className="h-10 px-4 rounded-xl border-2 border-[#1c1812] shadow-[0_2px_0_#1c1812] bg-white text-[#a1001a] text-sm font-medium hover:bg-[#f9dcd5] disabled:opacity-50 transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {revoking ? "Revoking..." : "Revoke all"}
          </button>
        )}
      </div>

    </div>
  );
}
