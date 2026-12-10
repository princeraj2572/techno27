"use client";
import { useEffect, useRef, useState } from "react";
import { Lock } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { statusDef } from "@/features/events/status-ui";

// Asks for the dev admin's password before an event's status changes. The server checks it again.
export default function StatusPasswordDialog({ eventName, from, to, onConfirm, onClose }: {
  eventName: string; from: string; to: string | null;
  onConfirm: (password: string) => Promise<void>; onClose: () => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (to) { setPassword(""); setError(""); } }, [to]);

  const next = to ? statusDef(to) : undefined;
  const now = statusDef(from);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) { setError("Enter your password."); input.current?.focus(); return; }
    setBusy(true); setError("");
    try { await onConfirm(password); onClose(); }
    catch (err) { setError(err instanceof Error ? err.message : "Couldn't change the status."); setPassword(""); input.current?.focus(); }
    finally { setBusy(false); }
  };

  return (
    <Dialog open={!!to} onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DialogContent className="max-w-md rounded-2xl border-[3px] border-[#1c1812] bg-[#fffaf0] p-0 shadow-[0_6px_0_#1c1812]">
        <form onSubmit={submit}>
          <div className="border-b-[3px] border-[#1c1812] px-5 py-4" style={{ background: next?.fill ?? "#f6efdf", color: next?.ink ?? "#1c1812" }}>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold"><Lock className="h-4 w-4" aria-hidden />{next?.action ?? `Set to ${next?.title ?? to}`}</DialogTitle>
            <DialogDescription className="mt-1 text-sm opacity-90" style={{ color: "inherit" }}>
              <b>{eventName}</b>: {now?.title ?? from} → {next?.title ?? to}
            </DialogDescription>
          </div>
          <div className="space-y-3 px-5 py-4">
            {next && <p className="text-sm text-[#1c1812]/80">{next.confirm ?? next.does}</p>}
            <label htmlFor="status-pw" className="block text-xs font-bold uppercase tracking-wider text-[#1c1812]/70">Your password</label>
            <input
              ref={input} id="status-pw" type="password" autoComplete="current-password" autoFocus value={password}
              onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} aria-describedby={error ? "status-pw-err" : undefined}
              className="w-full rounded-lg border-2 border-[#1c1812] bg-white px-3 py-2 text-base outline-none focus:ring-2 focus:ring-[#0f6b63]"
            />
            {error && <p id="status-pw-err" role="alert" className="text-sm font-bold text-[#a1001a]">{error}</p>}
          </div>
          <div className="flex justify-end gap-2 border-t-2 border-dashed border-[#1c1812]/20 px-5 py-3">
            <button type="button" onClick={onClose} disabled={busy} className="rounded-lg border-2 border-[#1c1812] bg-white px-4 py-2 text-sm font-bold disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={busy} className="rounded-lg border-2 border-[#1c1812] px-4 py-2 text-sm font-bold shadow-[0_2px_0_#1c1812] disabled:opacity-50" style={{ background: next?.fill ?? "#0f6b63", color: next?.ink ?? "#fff" }}>
              {busy ? "Checking…" : "Confirm"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
