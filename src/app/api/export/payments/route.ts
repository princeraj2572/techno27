import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/features/users/user.model";
import { Transaction } from "@/features/payments/transaction.model";
import * as XLSX from "xlsx";
import { literalRegex } from "@/lib/search";
import { loadDues } from "@/features/payments/dues";

function getSecret() {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is not set");
  return new TextEncoder().encode(s);
}

async function getAuthRole(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, getSecret());
    return (payload.role as string) ?? null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const role = await getAuthRole();
  if (role !== "DEV_ADMIN") { // payments: dev team only
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp     = req.nextUrl.searchParams;
  const q      = sp.get("q")      ?? "";
  const status = sp.get("status") ?? "";

  await connectToDatabase();

  const userFilter: Record<string, unknown> = { role: "EXTERNAL_USER" };
  if (q) {
    const r = literalRegex(q);
    userFilter.$or = [{ fullName: r }, { email: r }];
  }

  const externalUsers = await User.find(userFilter)
    .select("fullName email participantId mobileNumber collegeName city state")
    .lean();

  const emails = externalUsers.map((u: { email: string }) => u.email);
  // what each person owes comes from the same rule as their payment page (every event they're in)
  const [dues, allTx] = await Promise.all([loadDues(emails), Transaction.find({ userEmail: { $in: emails } }).select("userEmail").lean()]);
  const txCount = new Map<string, number>();
  for (const tx of allTx as { userEmail: string }[]) txCount.set(tx.userEmail, (txCount.get(tx.userEmail) ?? 0) + 1);

  type Row = {
    "Full Name": string; "Email": string; "Participant ID": string;
    "Mobile": string; "College": string; "City": string; "State": string;
    "Events": string; "Total Payable (₹)": number; "Amount Confirmed (₹)": number; "Still Due (₹)": number;
    "Transactions": number; "Clearance Status": string;
  };

  let rows: Row[] = JSON.parse(JSON.stringify(externalUsers)).map((u: {
    email: string; fullName: string; participantId?: string;
    mobileNumber?: string; collegeName?: string; city?: string; state?: string;
  }) => {
    const d = dues.get(u.email)!;
    return {
      "Full Name":            u.fullName,
      "Email":                u.email,
      "Participant ID":       u.participantId ?? "—",
      "Mobile":               u.mobileNumber  ?? "—",
      "College":              u.collegeName   ?? "—",
      "City":                 u.city          ?? "—",
      "State":                u.state         ?? "—",
      "Events":               d.eventRows.map((r) => r.name).join(", ") || "—",
      "Total Payable (₹)":    d.payable,
      "Amount Confirmed (₹)": d.acknowledged,
      "Still Due (₹)":        d.remaining,
      "Transactions":         txCount.get(u.email) ?? 0,
      "Clearance Status":     d.payable === 0 ? "No events" : d.cleared ? "Cleared" : "Pending",
    };
  });

  if (status === "cleared") rows = rows.filter((r) => r["Clearance Status"] === "Cleared");
  if (status === "pending")  rows = rows.filter((r) => r["Clearance Status"] === "Pending");

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Payments");

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="payments.xlsx"`,
    },
  });
}
