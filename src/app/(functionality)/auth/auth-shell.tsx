"use client";
// What the auth scenes (components/CanAuthScene and the signup frame) show besides the form: who pays, and how
// password reset works. The old ticket card that used to hold them is gone.
import { display } from "@/components/indie";
import { mono } from "@/components/home/fonts";
import { INK } from "@/components/indie/gold-poster";

export { INK };

/** Who pays: OPJU free; externals free for some events, otherwise up to ₹499 (same rules as the dashboard payment page). */
export function Fare() {
  return (
    <div>
      <p className={`mb-1.5 text-[10px] tracking-[0.3em] text-black/60 lg:text-xs ${mono.className}`}>FARE</p>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
        <div className="rounded-lg border-2 px-3 py-2" style={{ borderColor: INK, background: "#e3f2ef" }}>
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0e5b57]">OPJU student</p>
          <p className={`text-lg leading-tight lg:text-2xl ${display.className}`} style={{ color: INK }}>FREE</p>
          <p className="text-[10px] leading-snug text-black/70">With your <b>@opju.ac.in</b> email</p>
        </div>
        <div className="rounded-lg border-2 px-3 py-2" style={{ borderColor: INK, background: "#fde8d7" }}>
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#a33517]">External</p>
          <p className={`whitespace-nowrap text-lg leading-tight lg:text-2xl ${display.className}`} style={{ color: INK }}>Free–₹499</p>
          <p className="text-[10px] leading-snug text-black/70">Some events free · max <b>₹499</b></p>
        </div>
      </div>
    </div>
  );
}

/** Stub note for the password-reset flow (same rules as otp-actions: 10-minute codes, 1 resend per minute). */
export function ResetHowTo() {
  return (
    <div>
      <p className={`mb-1.5 text-[10px] tracking-[0.3em] text-black/60 lg:text-xs ${mono.className}`}>HOW IT WORKS</p>
      <ol className="space-y-1.5 rounded-lg border-2 bg-[#e3f2ef] px-3 py-2.5 text-xs leading-snug text-black/80 lg:text-sm" style={{ borderColor: INK }}>
        <li><b>1.</b> Enter the email you signed up with.</li>
        <li><b>2.</b> Type the 6-digit code we email you. It works for <b>10 minutes</b>; check spam if it&apos;s late.</li>
        <li><b>3.</b> Choose a new password and sign in.</li>
      </ol>
    </div>
  );
}
