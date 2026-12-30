"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateEventStatusAction, updateEventFeesAction } from "@/features/events/event-actions";
import { generateEventManagerAction } from "@/features/management/management-actions";
import { Copy, Check, UserCog, RefreshCw, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { TicketTitle } from "@/components/indie/gold-poster";
import RegistrationControls from "./RegistrationControls";
import StatusPasswordDialog from "../StatusPasswordDialog";
import { statusDef } from "@/features/events/status-ui";
import { notify, reason } from "@/lib/notify";

interface EventData {
  _id: string; name: string; description?: string; status: string;
  teamSize?: number; internalFee?: number; externalFee?: number;
  prizeMoney?: number; maxParticipants?: number; registeredCount?: number;
  category?: string;
}

export type EMData = { userId: string; fullName: string; email: string; password: string };

// The page loads the event on the server and passes it in, so there's no loading flash.
export default function EventDetailClient({ initialEvent, initialEm, initialFaculty }: { initialEvent: EventData; initialEm: EMData | null; initialFaculty: EMData | null }) {
  const [event, setEvent] = useState<EventData>(initialEvent);
  const eventId = initialEvent._id;
  const [actionLoading, setActionLoading] = useState("");
  const [feeEditing, setFeeEditing] = useState(false);
  const [fees, setFees] = useState({
    internalFee: initialEvent.internalFee ?? 0,
    externalFee: initialEvent.externalFee ?? 0,
    prizeMoney: initialEvent.prizeMoney ?? 0,
    maxParticipants: initialEvent.maxParticipants ?? 0,
  });

  // every status change asks for the dev admin's password (StatusPasswordDialog); the server checks it
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  const handleStatusChange = (status: string) => setPendingStatus(status);
  const applyStatus = async (password: string) => {
    const status = pendingStatus!;
    setActionLoading(status);
    try {
      await updateEventStatusAction(event._id, status as import("@/features/events/event.model").IEvent["status"], password);
      setEvent((prev) => ({ ...prev, status }));
      notify.success("Status changed", `${event.name} is now ${(statusDef(status)?.title ?? status).toLowerCase()}.`);
    } finally {
      setActionLoading("");
    }
  };

  const handleSaveFees = async () => {
    setActionLoading("fees");
    try {
      await updateEventFeesAction(event._id, fees);
      setEvent((prev) => ({ ...prev, ...fees }));
      setFeeEditing(false);
      notify.success("Fees saved", `${event.name} is updated.`);
    } catch (err: unknown) {
      notify.error("Couldn't save the fees", reason(err, "Try again."));
    } finally {
      setActionLoading("");
    }
  };

  const current     = statusDef(event.status);
  // the limit counts people; registrations are teams, so places taken = teams x team size (same rule as registration)
  const teams       = event.registeredCount ?? 0;
  const max         = event.maxParticipants ?? 0;
  const taken       = teams * (event.teamSize ?? 1);
  const pct         = max > 0 ? Math.round((taken / max) * 100) : 0;
  const left        = max > 0 ? Math.max(0, max - taken) : null;

  const inputClass  = "h-9 rounded-xl border-[#1c1812]/20 text-sm focus:ring-[#f5c928] focus:border-[#1c1812]/30";

  return (
    <div className="">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-7">

        {/* Header */}
        <div className="flex items-start flex-wrap justify-between gap-x-4 gap-y-3">
          <div>
            <Link href="/dev/events" className="inline-flex items-center gap-1 text-xs text-[#1c1812]/65 hover:text-[#0f6b63] transition-colors mb-1 tap-target">
              ← Events
            </Link>
            <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">{event.name}</TicketTitle>
            {event.category && <p className="text-xs text-[#1c1812]/65 mt-0.5">{event.category}</p>}
          </div>
          <span className="shrink-0 rounded-full border-2 border-[#1c1812] px-3 py-1 text-xs font-bold" style={{ background: current?.fill ?? "#fff", color: current?.ink ?? "#1c1812" }}>
            {current?.title ?? event.status.replace(/_/g, " ").toLowerCase()}
          </span>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: (event.teamSize ?? 1) > 1 ? "Teams registered" : "Registered", value: teams, bg: "bg-[#0f6b63]", label_c: "text-white/80", val_c: "text-white" },
            { label: "Places (people)", value: max || "No limit", bg: "bg-white", label_c: "text-[#1c1812]/65", val_c: "text-[#1c1812]" },
            { label: "Places left",     value: left ?? "No limit", bg: "bg-white", label_c: "text-[#1c1812]/65", val_c: left === 0 ? "text-[#a1001a]" : "text-[#1c1812]" },
            { label: "Team size",       value: event.teamSize ?? 1, bg: "bg-[#fde9a8]", label_c: "text-[#1c1812]/65", val_c: "text-[#1c1812]" },
          ].map((stat) => (
            <div key={stat.label} className={`rounded-2xl border-[3px] border-[#1c1812] px-4 py-4 shadow-[0_4px_0_#1c1812] ${stat.bg}`}>
              <p className={`text-xs font-medium mb-1 ${stat.label_c}`}>{stat.label}</p>
              <p className={`${typeof stat.value === "string" ? "text-xl" : "text-3xl"} font-bold tabular-nums leading-none ${stat.val_c}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Fill bar */}
        {(event.maxParticipants ?? 0) > 0 && (
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-[#efe4cc] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${pct >= 90 ? "bg-[#c8421f]" : pct >= 60 ? "bg-[#f5c928]" : "bg-[#0f6b63]"}`}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
            <span className="w-28 text-right text-xs tabular-nums text-[#1c1812]/65">{taken} of {max} places ({pct}%)</span>
          </div>
        )}

        {/* Registration status: every status in order, the current one on top */}
        <RegistrationControls eventName={event.name} status={event.status} busy={actionLoading} onChange={handleStatusChange} />
        <StatusPasswordDialog eventName={event.name} from={event.status} to={pendingStatus} onConfirm={applyStatus} onClose={() => setPendingStatus(null)} />

        {/* Fees & prize pool */}
        <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-5 py-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-semibold text-[#1c1812]/65">Fees &amp; prize pool</p>
            <button
              onClick={() => setFeeEditing(!feeEditing)}
              className="text-xs text-[#0f6b63] hover:text-[#0f6b63] font-medium"
            >
              {feeEditing ? "Cancel" : "Edit"}
            </button>
          </div>
          {feeEditing ? (
            <div className="grid grid-cols-2 gap-4">
              {([
                ["Internal Fee (₹)",   "internalFee",   fees.internalFee],
                ["External Fee (₹)",   "externalFee",   fees.externalFee],
                ["Prize Money (₹)",    "prizeMoney",    fees.prizeMoney],
                ["Max Participants",   "maxParticipants", fees.maxParticipants],
              ] as [string, keyof typeof fees, number][]).map(([label, key, val]) => (
                <div key={key} className="space-y-1">
                  <Label className="text-xs text-[#1c1812]/75">{label}</Label>
                  <Input
                    type="number"
                    value={val}
                    onChange={(e) => setFees((p) => ({ ...p, [key]: Number(e.target.value) }))}
                    className={inputClass}
                  />
                </div>
              ))}
              <div className="col-span-2">
                <Button
                  onClick={handleSaveFees}
                  disabled={actionLoading === "fees"}
                  className="bg-[#0f6b63] hover:bg-[#0b4f49] text-white text-sm"
                >
                  {actionLoading === "fees" ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                ["Internal Fee",    `₹${event.internalFee ?? 0}`],
                ["External Fee",    `₹${event.externalFee ?? 0}`],
                ["Prize Pool",      event.prizeMoney ? `₹${event.prizeMoney.toLocaleString("en-IN")}` : "—"],
                ["Max Participants", event.maxParticipants || "Unlimited"],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-xs text-[#1c1812]/65">{label}</p>
                  <p className="text-sm font-semibold text-[#1c1812] mt-0.5">{value}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <AccountCard eventId={eventId} initial={initialEm} />
        <AccountCard eventId={eventId} initial={initialFaculty} faculty />

      </div>
    </div>
  );
}

/** The event's manager or faculty login: shows the credentials, or a button to create them. */
function AccountCard({ eventId, initial, faculty = false }: { eventId: string; initial: EMData | null; faculty?: boolean }) {
  const title = faculty ? "Faculty" : "Event Manager";
  const [emData, setEmData] = useState<EMData | null>(initial);
  const [emGenerating, setEmGenerating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const handleGenerateEM = async () => {
    setEmGenerating(true);
    try {
      const result = await generateEventManagerAction(eventId, faculty);
      setEmData(result);
      notify.success(`${faculty ? "Faculty" : "Manager"} account ready`, `${result.email} can sign in now.`);
    } catch (e) {
      notify.error(`Couldn't create the ${faculty ? "faculty" : "manager"} account`, reason(e, "Try again."));
    } finally {
      setEmGenerating(false);
    }
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  return (
    <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-5 py-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <UserCog className="h-4 w-4 text-[#0f6b63]" />
          <p className="text-xs font-semibold text-[#1c1812]/65">{title} account</p>
        </div>
        {emData && (
          <Link href={`/event-manager/${eventId}/participants`} className="text-xs text-[#0f6b63] hover:text-[#0f6b63] font-medium tap-target">
            View participants
          </Link>
        )}
      </div>

      {emData ? (
        <div className="space-y-2">
          {[
            { label: "Email", value: emData.email, key: "email" },
            { label: "Password", value: emData.password, key: "pass" },
          ].map(({ label, value, key }) => (
            <div key={key} className="flex items-center gap-3 bg-[#f6efdf] rounded-xl px-3 py-2">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-[#1c1812]/65 font-medium">{label}</p>
                <code className="text-xs font-mono text-[#1c1812] break-all">{key === "pass" && !showPassword ? "••••••••" : value}</code>
              </div>
              {key === "pass" && (
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="shrink-0 text-[#1c1812]/65 transition-colors hover:text-[#0f6b63]"
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              )}
              <button
                onClick={() => copyText(value, key)}
                className="shrink-0 text-[#1c1812]/65 hover:text-[#0f6b63] transition-colors"
              >
                {copied === key
                  ? <Check className="h-3.5 w-3.5 text-[#0f6b63]" />
                  : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          ))}
          <p className="text-[10px] text-[#1c1812]/65 mt-1">
            Share these credentials with the {title.toLowerCase()}. They can log in at{" "}
            <code className="font-mono">/auth/login</code>.
          </p>
        </div>
      ) : (
        <div className="text-center py-4">
          <p className="text-xs text-[#1c1812]/65 mb-3">No {title.toLowerCase()} assigned yet.</p>
          <button
            onClick={handleGenerateEM}
            disabled={emGenerating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border-2 border-[#1c1812] shadow-[0_2px_0_#1c1812] bg-[#0f6b63] hover:bg-[#0b4f49] disabled:opacity-50 text-white text-xs font-bold transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${emGenerating ? "animate-spin" : ""}`} />
            {emGenerating ? "Generating..." : `Generate ${title} ID`}
          </button>
        </div>
      )}
    </div>
  );
}
