"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TicketTitle } from "@/components/indie/gold-poster";
import { notify } from "@/lib/notify";

export default function CreateManagementPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    mobileNumber: "",
    role: "MANAGEMENT_ADMIN" as "MANAGEMENT_ADMIN" | "EVENT_MANAGER",
    department: "",
    gender: "Male" as "Male" | "Female" | "Other",
  });
  const [loading, setLoading] = useState(false);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/admin/management/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (d.success) {
        notify.success("Account created", `${form.fullName} can now sign in.`);
        router.push("/dev/management"); // the toast stays up across the page change
      } else {
        notify.error("Couldn't create the account", d.error ?? "Check the details and try again.");
      }
    } catch {
      notify.error("Couldn't reach the server", "Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "h-10 rounded-xl border-[#1c1812]/20 text-sm focus:ring-[#f5c928] focus:border-[#1c1812]/30";
  const selectClass = "w-full h-10 px-3 rounded-xl border-2 border-[#1c1812] bg-white text-sm text-[#1c1812]/85 focus:outline-none focus:ring-2 focus:ring-[#f5c928] focus:border-[#1c1812]/30";

  return (
    <div className="">
      <div className="max-w-xl mx-auto px-4 py-8 space-y-7">

        {/* Header */}
        <div className="flex items-center flex-wrap justify-between gap-x-4 gap-y-3">
          <div>
            <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">Create account</TicketTitle>
            <p className="text-xs text-[#1c1812]/65 mt-0.5">Add a Management Admin or Event Manager</p>
          </div>
        </div>

        {/* Form */}
        <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-5 py-5">
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Role */}
            <div className="space-y-1.5">
              <Label className="text-xs text-[#1c1812]/75">Role</Label>
              <select value={form.role} onChange={(e) => set("role", e.target.value)} className={selectClass} required>
                <option value="MANAGEMENT_ADMIN">Management Admin</option>
                <option value="EVENT_MANAGER">Event Manager</option>
              </select>
            </div>

            {/* Full name */}
            <div className="space-y-1.5">
              <Label className="text-xs text-[#1c1812]/75">Full Name</Label>
              <Input value={form.fullName} onChange={(e) => set("fullName", e.target.value)} className={inputClass} required />
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <Label className="text-xs text-[#1c1812]/75">Email</Label>
              <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className={inputClass} placeholder="e.g. manager@opju.ac.in" required />
            </div>

            {/* Mobile */}
            <div className="space-y-1.5">
              <Label className="text-xs text-[#1c1812]/75">Mobile Number</Label>
              <Input value={form.mobileNumber} onChange={(e) => set("mobileNumber", e.target.value)} className={inputClass} required />
            </div>

            {/* Department */}
            <div className="space-y-1.5">
              <Label className="text-xs text-[#1c1812]/75">Department <span className="text-[#1c1812]/45">(optional)</span></Label>
              <Input value={form.department} onChange={(e) => set("department", e.target.value)} className={inputClass} />
            </div>

            {/* Gender */}
            <div className="space-y-1.5">
              <Label className="text-xs text-[#1c1812]/75">Gender</Label>
              <select value={form.gender} onChange={(e) => set("gender", e.target.value)} className={selectClass}>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label className="text-xs text-[#1c1812]/75">Password</Label>
              <Input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} className={inputClass} required minLength={8} placeholder="Min 8 characters" />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-xl border-2 border-[#1c1812] shadow-[0_2px_0_#1c1812] bg-[#0f6b63] text-white text-sm font-bold hover:bg-[#0b4f49] disabled:opacity-50 transition-colors"
            >
              {loading ? "Creating..." : "Create account"}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
