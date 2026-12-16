"use client";
import { CARD_UI } from "@/components/indie/gold-poster";
import { useState } from "react";
import Image from "next/image";
import { addTransactionIdAction } from "@/features/payments/payment-actions";
import type { IPaymentSummary } from "@/features/payments/payment-actions";
import { AlertTriangle, CheckCircle2, Clock, ExternalLink, X, QrCode, ChevronDown, Users, User } from "lucide-react";
import { display } from "@/components/indie";
import { MAX_PAYMENT, SOLO_FEE_1, SOLO_FEE_2, TEAM_FEE } from "@/features/payments/payment-constants";

// The 2027 Easebuzz link. Set to "" to hide the Pay button (the page then says the link isn't available yet).
// The QR in public/images/payment/easebuzz-qr.png points to the same link.
const EASEBUZZ_URL = "https://smartpay.easebuzz.in/125084/Technorollix2027";

interface Props {
  userEmail: string;
  summary: IPaymentSummary;
}

// Numbered step title inside the payment window
function ModalStep({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 text-lg font-bold uppercase tracking-wide">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center border-2 border-black bg-[#7a1c1c] text-base text-[#f5edd8] ${display.className}`}>{n}</span>
      {children}
    </p>
  );
}

// Maroon heading that sits directly on the page background
function Heading({ children }: { children: React.ReactNode }) {
  return (
    <p className={`text-2xl text-[#1c1812] ${display.className}`}>
      {children}
    </p>
  );
}

export default function PaymentClient({ userEmail, summary: initial }: Props) {
  const [payableAmount]       = useState(initial.payableAmount);
  const acknowledgedAmount = initial.acknowledgedAmount;
  const payClearance       = initial.payClearance;
  const [transactions, setTransactions]             = useState(initial.transactions);
  const [showModal, setShowModal]                   = useState(false);
  const [txInput, setTxInput]                       = useState("");
  const [submitting, setSubmitting]                 = useState(false);
  const [error, setError]                           = useState("");
  const [success, setSuccess]                       = useState("");

  const remaining = Math.max(payableAmount - acknowledgedAmount, 0);
  const eventCount = initial.eventRows.length;
  const payButton = (
    <button
      onClick={() => setShowModal(true)}
      className={`h-14 w-full rounded-2xl border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] bg-[#ff6a00] text-xl uppercase tracking-wide text-black hover:bg-[#f5c928] active:translate-y-0 sm:h-16 sm:text-2xl ${display.className} card-lift`}
    >
      Pay ₹{remaining}<span className="hidden sm:inline"> via Easebuzz</span>
    </button>
  );
  const isCapped = (initial.individualCount + initial.teamCount) >= 4;
  const solo = initial.individualCount, teams = initial.teamCount;
  const feeLines: [string, string][] = isCapped
    ? [[`${solo + teams} events, 4 or more`, `flat ₹${MAX_PAYMENT}`]]
    : [
        ...(solo ? [[`${solo} solo event${solo > 1 ? "s" : ""}`, `₹${solo > 1 ? SOLO_FEE_2 : SOLO_FEE_1}`] as [string, string]] : []),
        ...(teams ? [[`${teams} team event${teams > 1 ? "s" : ""} × ₹${TEAM_FEE}`, `₹${teams * TEAM_FEE}`] as [string, string]] : []),
      ];

  const handleSubmit = async () => {
    if (!txInput.trim()) return;
    setSubmitting(true);
    setError("");
    try {
      await addTransactionIdAction(txInput.trim(), userEmail, remaining);
      setTransactions((prev) => [
        {
          transactionId: txInput.trim(),
          currentPayAmount: remaining,
          amountAtAdmin: 0,
          acknowledgementByAdmin: false,
          clearanceApproval: false,
          createdAt: new Date(),
        } as typeof prev[0],
        ...prev,
      ]);
      setSuccess("Transaction ID submitted. Approval is pending from admin.");
      setTxInput("");
      setShowModal(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to submit. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">

      {/* overpaid: e.g. left an event after paying */}
      {initial.overpaid > 0 && (
        <p role="status" className="rounded-2xl border-[3px] border-[#1c1812] bg-[#fde9a8] px-5 py-3 text-sm font-semibold text-[#1c1812] shadow-[0_3px_0_#1c1812]">
          You&apos;ve paid ₹{initial.overpaid} more than you now owe, probably because you left an event after paying. Ask the help desk about a refund.
        </p>
      )}

      {/* 1. Status */}
      <div
        className={`rounded-2xl border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] px-6 py-6 ${
          payClearance ? "bg-[#1f8a3a] text-white" : "bg-[#f5c928] text-black"
        }`}
      >
        {payClearance ? (
          <div className="flex items-center gap-4">
            <CheckCircle2 className="h-10 w-10 shrink-0" />
            <div>
              <p className="text-sm font-bold uppercase tracking-widest">Payment status</p>
              <p className={`text-2xl leading-tight ${display.className}`}>Fully cleared — you&apos;re all set!</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest">Payment not cleared · amount due</p>
              <p className={`text-6xl leading-none tabular-nums ${display.className}`}>₹{remaining}</p>
              <p className="mt-2 text-base font-semibold">
                {eventCount} event{eventCount !== 1 ? "s" : ""} · Total fee: ₹{payableAmount}
                {isCapped && (
                  <span className="ml-2 bg-black px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-[#f5c928]">Cap applied</span>
                )}
              </p>
            </div>
            {acknowledgedAmount > 0 && (
              <div className="rounded-xl bg-white/80 px-4 py-2 text-right">
                <p className="text-xs font-bold uppercase tracking-widest text-black/60">Received</p>
                <p className={`text-3xl tabular-nums ${display.className}`}>₹{acknowledgedAmount}</p>
              </div>
            )}
            {EASEBUZZ_URL && <div className="w-full">{payButton}</div>}
          </div>
        )}
      </div>

      {/* 2. Registered events */}
      <div className="space-y-3">
        <Heading>Your registrations</Heading>
        <div className={`${CARD_UI} overflow-hidden`}>
          <div className="divide-y-2 divide-black/15">
            {initial.eventRows.map((ev) => (
              <div key={ev.eventId} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center border-2 border-black ${ev.isIndividual ? "bg-[#f5c928]" : "bg-[#0e5b57] text-white"}`}>
                    {ev.isIndividual ? <User className="h-5 w-5" /> : <Users className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold uppercase leading-tight">{ev.name}</p>
                    <span className="text-sm font-bold uppercase tracking-wider text-[#7a1c1c]">
                      {ev.isIndividual ? "Individual" : "Team"}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 border-t-2 border-black bg-[#e8d9ae] px-5 py-3">
            {/* Fees are a bundle (two solo events cost ₹199 together, 4+ events are flat), so the bill explains the
                total instead of pricing each event, which never added up. */}
            <div className="min-w-0 flex-1 space-y-0.5 text-sm font-semibold text-black/70">
              {feeLines.map(([label, value]) => (
                <p key={label} className="flex justify-between gap-3"><span>{label}</span><span className="tabular-nums">{value}</span></p>
              ))}
            </div>
            <p className="text-base font-bold uppercase">
              Total <span className={`ml-1 text-2xl text-[#7a1c1c] tabular-nums ${display.className}`}>₹{payableAmount}</span>
            </p>
          </div>
        </div>
      </div>

      <PaymentGuide userEmail={userEmail} feesCollapsed />

      {/* 5. Pay CTA */}
      {!payClearance && !EASEBUZZ_URL && (
        <p role="status" className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-white/70 px-5 py-4 text-center text-lg font-bold">
          Payment link not available yet. It will appear here when registration opens.
        </p>
      )}
      {!payClearance && EASEBUZZ_URL && payButton}

      {/* 6. Success */}
      {success && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] bg-[#c9f0c9] px-5 py-4 text-[#0d3d1a]">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" />
          <p className="text-lg font-semibold leading-snug">{success}</p>
        </div>
      )}

      {/* 7. Transaction history */}
      {transactions.length > 0 && (
        <div className="space-y-3">
          <Heading>Transaction history</Heading>
          <div className="space-y-3">
            {transactions.map((tx) => (
              <div
                key={tx.transactionId}
                className={`${CARD_UI} border-l-8 px-5 py-4 ${
                  tx.clearanceApproval
                    ? "border-l-[#1f8a3a]"
                    : tx.acknowledgementByAdmin
                    ? "border-l-[#0b2a6b]"
                    : "border-l-[#e8851a]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <code className="min-w-0 truncate font-mono text-base font-bold">{tx.transactionId}</code>
                  {tx.clearanceApproval ? (
                    <span className="flex shrink-0 items-center gap-1 bg-[#1f8a3a] px-2 py-1 text-sm font-bold uppercase tracking-wider text-white">
                      <CheckCircle2 className="h-4 w-4" /> Cleared
                    </span>
                  ) : tx.acknowledgementByAdmin ? (
                    <span className="flex shrink-0 items-center gap-1 bg-[#0b2a6b] px-2 py-1 text-sm font-bold uppercase tracking-wider text-white">
                      <CheckCircle2 className="h-4 w-4" /> ₹{tx.amountAtAdmin} received
                    </span>
                  ) : (
                    <span className="flex shrink-0 items-center gap-1 bg-[#e8851a] px-2 py-1 text-sm font-bold uppercase tracking-wider text-black">
                      <Clock className="h-4 w-4" /> Pending
                    </span>
                  )}
                </div>
                <p className="mt-1 text-base text-black/65">
                  ₹{tx.currentPayAmount} submitted · {new Date(tx.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. Payment modal */}
      {showModal && (
        <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/70 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Complete payment">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] bg-white text-[#1a0505]">
            <div className="flex items-center justify-between border-b-2 border-black bg-[#7a1c1c] px-5 py-4 text-[#f5edd8]">
              <p className={`text-xl ${display.className}`}>Complete payment</p>
              <button
                onClick={() => setShowModal(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center border-2 border-black bg-[#f5c928] text-black hover:bg-[#ff6a00]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 px-5 py-5">
              {/* Step 1: pay */}
              <section className="space-y-3">
                <ModalStep n="1">Pay on Easebuzz</ModalStep>
                <div className="grid grid-cols-[auto_1fr] border-2 border-black text-black">
                  <p className="border-b-2 border-black bg-[#f5c928] px-3 py-2 text-xs font-bold uppercase tracking-widest">Amount</p>
                  <p className={`border-b-2 border-l-2 border-black bg-[#f5c928] px-3 py-1 text-3xl tabular-nums ${display.className}`}>₹{remaining}</p>
                  <p className="border-b-2 border-black px-3 py-2 text-xs font-bold uppercase tracking-widest">Email</p>
                  <p className="break-all border-b-2 border-l-2 border-black px-3 py-2 text-sm font-bold">{userEmail}</p>
                  <p className="px-3 py-2 text-xs font-bold uppercase tracking-widest">Events</p>
                  <p className="border-l-2 border-black px-3 py-2 text-sm font-bold">
                    <span className={`mr-1.5 text-xl tabular-nums ${display.className}`}>{eventCount}</span>
                    mention this on the form
                  </p>
                </div>

                <div className="flex flex-col items-center gap-4 rounded-xl bg-[#f6efdf] p-4 sm:flex-row">
                  <Image src="/images/payment/easebuzz-qr.png" alt="Easebuzz payment QR code" width={160} height={160} className="h-40 w-40 shrink-0 border-2 border-black bg-white" />
                  <div className="w-full space-y-3 text-center sm:text-left">
                    <p className="flex items-center justify-center gap-1.5 text-base font-bold sm:justify-start"><QrCode className="h-5 w-5" /> Scan with your phone camera</p>
                    <p className="text-sm text-black/65">On this device? Open the payment page instead:</p>
                    <a
                      href={EASEBUZZ_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] bg-[#7a1c1c] text-lg font-bold uppercase tracking-wider text-white hover:bg-[#5a1212] card-lift"
                    >
                      Open Easebuzz <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </section>

              {/* Step 2: transaction ID */}
              <section className="space-y-3 border-t-2 border-dashed border-black/25 pt-5">
                <ModalStep n="2">Submit your transaction ID</ModalStep>
                <p className="text-sm text-black/65">Easebuzz emails it to you after the payment.</p>
                <input
                  type="text"
                  value={txInput}
                  onChange={(e) => setTxInput(e.target.value)}
                  placeholder="Paste transaction ID here"
                  aria-label="Transaction ID"
                  className="h-12 w-full border-2 border-black bg-white px-3 font-mono text-base text-black placeholder:text-black/40 focus:outline-none focus:ring-4 focus:ring-[#f5c928]"
                />

                {error && (
                  <p role="alert" className="border-2 border-black bg-[#ffd0d0] px-3 py-2 text-base font-semibold text-[#6b0010]">{error}</p>
                )}

                <button
                  onClick={handleSubmit}
                  disabled={!txInput.trim() || submitting}
                  className="h-12 w-full rounded-2xl border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] bg-[#1f8a3a] text-lg font-bold uppercase tracking-wider text-white hover:bg-[#166b2c] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 card-lift"
                >
                  {submitting ? "Submitting…" : "Submit transaction ID"}
                </button>
              </section>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// Fee structure, how to pay and the important note. Shown even before any registration, so people can
// read the fees while registration is still closed.
export function PaymentGuide({ userEmail, feesCollapsed = false }: { userEmail: string; feesCollapsed?: boolean }) {
  return (
    <>
        {/* 3. Fee structure */}
        <div className="space-y-3">
          <Heading>Fee structure</Heading>
          <details open={!feesCollapsed} className={`${CARD_UI} group overflow-hidden`}>
            <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3 text-left hover:bg-[#f5c928]/40 [&::-webkit-details-marker]:hidden">
              <span className="text-base font-bold uppercase tracking-wide">Registration fee structure</span>
              <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" />
            </summary>
              <div className="space-y-4 border-t-2 border-black px-5 py-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { title: "Individual", icon: User, rows: [["1 event", "₹99"], ["2–3 events", "₹199"], ["4–7 events", "₹499"]] },
                    { title: "Team", icon: Users, rows: [["Per event", "₹199"], ["4–7 events", "₹499"]] },
                  ].map(({ title, icon: Icon, rows }) => (
                    <div key={title} className="rounded-xl bg-[#f6efdf] px-4 py-3">
                      <div className="mb-2 flex items-center gap-2 border-b-2 border-black/20 pb-2">
                        <Icon className="h-4 w-4 text-[#7a1c1c]" />
                        <p className="text-base font-bold uppercase tracking-wide text-[#7a1c1c]">{title}</p>
                      </div>
                      <div className="space-y-1.5">
                        {rows.map(([label, price]) => (
                          <div key={label} className="flex justify-between text-base">
                            <span className="text-black/70">{label}</span>
                            <span className="font-bold">{price}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <ul className="space-y-1.5 text-base leading-snug">
                  <li className="flex gap-2"><span className="font-bold text-[#7a1c1c]">•</span> Only outside participants pay. OPJU students (@opju.ac.in) register free.</li>
                  <li className="flex gap-2"><span className="font-bold text-[#7a1c1c]">•</span> Every outside participant in a team pays for that team, leader or member.</li>
                  <li className="flex gap-2"><span className="font-bold text-[#7a1c1c]">•</span> Events with team size of 1 count as individual.</li>
                  <li className="flex gap-2"><span className="font-bold text-[#7a1c1c]">•</span> ₹499 is the maximum cap across all events.</li>
                </ul>
              </div>
          </details>
        </div>

        {/* 4. How to pay */}
        <div className="space-y-3">
          <Heading>How to pay</Heading>
          <div className={`${CARD_UI} px-5 py-5`}>
            <ol className="space-y-4">
              {[
                { n: "1", text: "Click “Pay” — it opens the Easebuzz payment page. Or scan the QR code in the payment window with your phone." },
                { n: "2", text: <>Use this email on the payment page: <span className="break-all border-2 border-black bg-[#f5c928] px-2 py-0.5 font-bold text-black">{userEmail}</span></> },
                { n: "3", text: "On the payment page, mention the number of events you have registered for." },
                { n: "4", text: "After payment, Easebuzz emails you a transaction ID." },
                { n: "5", text: "Come back here, enter the transaction ID, and submit." },
              ].map(({ n, text }) => (
                <li key={n} className="flex items-start gap-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black bg-[#7a1c1c] text-lg text-[#f5edd8] ${display.className}`}>
                    {n}
                  </span>
                  <p className="pt-1 text-lg leading-snug">{text}</p>
                </li>
              ))}
            </ol>
          </div>

          {/* Important note */}
          <div className="flex items-start gap-3 rounded-2xl border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] bg-[#f5c928] px-5 py-4 text-black">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" />
            <div>
              <p className="text-lg font-bold uppercase tracking-wide">Important</p>
              <p className="text-base leading-snug">
                Use the same email as your account on the payment page, mention how many events you have registered for,
                and keep your transaction ID safe.
                Your payment shows as <strong>Pending</strong> until the admin approves it.
              </p>
            </div>
          </div>
        </div>
    </>
  );
}
