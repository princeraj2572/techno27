"use client";
import { useState } from "react";
import { generateAllEventManagersAction } from "@/features/management/management-actions";
import { UserCog, CheckCircle2 } from "lucide-react";
import { notify, reason } from "@/lib/notify";

export default function GenerateAllEMButton({ faculty = false }: { faculty?: boolean }) {
  const kind = faculty ? "faculty" : "manager";
  const [loading, setLoading]   = useState(false);
  const [done, setDone]         = useState(false);
  const [results, setResults]   = useState<{ name: string; status: string; email?: string; password?: string }[]>([]);
  const [showModal, setShowModal] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await generateAllEventManagersAction(faculty);
      setResults(res);
      setDone(true);
      setShowModal(true);
      const made = res.filter((r: { status: string }) => r.status === "created").length;
      notify.success(faculty ? "Faculty accounts ready" : "Manager accounts ready", made ? `${made} new account${made === 1 ? "" : "s"} created. Their logins are listed below.` : `Every fest already had a ${kind} account.`);
    } catch (e) {
      notify.error(`Couldn't create the ${kind} accounts`, reason(e, "Try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={handleGenerate}
        disabled={loading}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a33517] hover:text-[#c8421f] border border-[#c8421f]/30 rounded-lg px-3 py-2 disabled:opacity-50 transition-colors"
      >
        <UserCog className="h-3.5 w-3.5" />
        {loading ? "Generating..." : `${done ? "Re-generate" : "Generate All"} ${faculty ? "Faculty" : "EMs"}`}
      </button>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-[#1c1812]/10">
              <p className="text-sm font-semibold text-[#1c1812]">{faculty ? "Faculty" : "Event Manager"} Accounts</p>
              <button onClick={() => setShowModal(false)} className="text-xs text-[#1c1812]/65 hover:text-[#1c1812]/85">Close</button>
            </div>
            <div className="overflow-y-auto px-5 py-4 space-y-2">
              {results.map((r) => (
                <div key={r.name} className={`border rounded-xl px-4 py-3 ${r.status === "created" ? "border-l-4 border-l-[#0f6b63] border-[#1c1812]/10" : "border-[#1c1812]/10"}`}>
                  <div className="flex items-center gap-2 mb-1">
                    {r.status === "created"
                      ? <CheckCircle2 className="h-3.5 w-3.5 text-[#0f6b63] shrink-0" />
                      : <UserCog className="h-3.5 w-3.5 text-[#1c1812]/65 shrink-0" />
                    }
                    <p className="text-sm font-semibold text-[#1c1812]">{r.name}</p>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${r.status === "created" ? "bg-[#d9efe9] text-[#0f6b63]" : "bg-[#efe4cc] text-[#1c1812]/65"}`}>
                      {r.status === "created" ? "New" : "Exists"}
                    </span>
                  </div>
                  {r.email && (
                    <div className="pl-5 space-y-0.5">
                      <p className="text-xs font-mono text-[#1c1812]/85">Email: {r.email}</p>
                      <p className="text-xs font-mono text-[#0f6b63] font-semibold">Pass: {r.password}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
