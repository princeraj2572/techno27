export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { connectToDatabase } from "@/lib/mongodb";
import mongoose from "mongoose";
import { CheckCircle2, XCircle } from "lucide-react";
import { TicketTitle } from "@/components/indie/gold-poster";

async function getSystemStats() {
  await connectToDatabase();
  const conn = mongoose.connection;
  const isConnected = conn.readyState === 1;
  const db = conn.db;
  let collectionStats: { name: string; count: number }[] = [];

  if (db && isConnected) {
    try {
      const collections = await db.listCollections().toArray();
      const counts = await Promise.all(
        collections.map(async (col) => ({
          name: col.name,
          count: await db.collection(col.name).countDocuments(),
        }))
      );
      collectionStats = counts.sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      collectionStats = [];
    }
  }

  return {
    isConnected,
    readyState: conn.readyState,
    dbName: conn.name ?? "unknown",
    collectionStats,
  };
}

const READY_STATE: Record<number, string> = {
  0: "Disconnected",
  1: "Connected",
  2: "Connecting",
  3: "Disconnecting",
};

export default async function DevSystemPage() {
  const user = await getUser();
  if (!user || user.role !== "DEV_ADMIN") redirect("/dashboard");

  const stats = await getSystemStats().catch(() => ({
    isConnected: false,
    readyState: 0,
    dbName: "unknown",
    collectionStats: [],
  }));

  const totalDocs = stats.collectionStats.reduce((s, c) => s + c.count, 0);

  return (
    <div className="">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-7">

        {/* Header */}
        <div className="flex items-center flex-wrap justify-between gap-x-4 gap-y-3">
          <div>
            <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">System</TicketTitle>
            <p className="text-xs text-[#1c1812]/65 mt-0.5">DB health &amp; stats</p>
          </div>
        </div>

        {/* Connection status card */}
        <div className={`rounded-2xl border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] px-5 py-5 flex items-center gap-4 ${
          stats.isConnected ? "bg-[#d9efe9]" : "bg-[#f9dcd5]"
        }`}>
          {stats.isConnected
            ? <CheckCircle2 className="h-6 w-6 text-[#0f6b63] shrink-0" />
            : <XCircle className="h-6 w-6 text-[#a1001a] shrink-0" />}
          <div>
            <p className={`text-sm font-bold ${stats.isConnected ? "text-[#0b4f49]" : "text-[#7a0014]"}`}>
              MongoDB {READY_STATE[stats.readyState] ?? "Unknown"}
            </p>
            <p className="text-xs text-[#1c1812]/65 mt-0.5">
              Database <code className="font-mono">{stats.dbName}</code>
            </p>
          </div>
        </div>

        {/* Stats cards row */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#0f6b63] rounded-2xl px-5 py-4 border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]">
            <p className="text-xs font-semibold text-white">Total documents</p>
            <p className="text-3xl font-bold text-white tabular-nums mt-1">{totalDocs.toLocaleString()}</p>
          </div>
          <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-5 py-4">
            <p className="text-xs font-medium text-[#1c1812]/65">Collections</p>
            <p className="text-3xl font-bold text-[#1c1812] tabular-nums mt-1">{stats.collectionStats.length}</p>
            <p className="text-xs text-[#1c1812]/65 mt-1">NODE_ENV: <code className="font-mono">{process.env.NODE_ENV ?? "unknown"}</code></p>
          </div>
        </div>

        {/* Collection counts */}
        <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-5 py-5">
          <p className="text-xs font-semibold text-[#1c1812]/65 mb-4">Collection counts</p>
          {stats.collectionStats.length === 0 ? (
            <p className="text-sm text-[#1c1812]/65">No collections found or DB not connected.</p>
          ) : (
            <div className="space-y-0">
              {stats.collectionStats.map((col, i) => (
                <div key={col.name} className={`flex items-center justify-between py-2.5 ${i < stats.collectionStats.length - 1 ? "border-b border-[#1c1812]/5" : ""}`}>
                  <code className="text-xs font-mono text-[#1c1812]/75">{col.name}</code>
                  <div className="flex items-center gap-3">
                    {/* Mini fill bar */}
                    <div className="w-20 h-1 bg-[#efe4cc] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0f6b63] rounded-full"
                        style={{ width: `${Math.min((col.count / Math.max(totalDocs, 1)) * 100 * 3, 100)}%` }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-[#1c1812] tabular-nums w-12 text-right">{col.count}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
