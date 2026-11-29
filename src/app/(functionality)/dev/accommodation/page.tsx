export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { connectToDatabase } from "@/lib/mongodb";
import { Accommodation } from "@/features/accommodation/accommodation.model";
import { Button } from "@/components/ui/button";
import { Hotel, Building2, Calendar, Phone, Users, ChevronRight } from "lucide-react";
import Link from "next/link";
import { TicketTitle } from "@/components/indie/gold-poster";

type AccomItem = {
  _id: string; gender?: string; universityName?: string; groupName?: string;
  arrivalTime?: string; departureTime?: string; additionalDetails?: string;
  userId?: { fullName?: string; email?: string; mobileNumber?: string } | null;
};

const GENDERS = ["Male", "Female", "Other"];

async function getData(page: number, limit: number, gender: string) {
  await connectToDatabase();
  const filter = GENDERS.includes(gender) ? { gender } : {};
  const [items, total, maleCount, femaleCount, otherCount] = await Promise.all([
    Accommodation.find(filter)
      .populate("userId", "fullName email mobileNumber")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Accommodation.countDocuments(filter),
    Accommodation.countDocuments({ gender: "Male" }),
    Accommodation.countDocuments({ gender: "Female" }),
    Accommodation.countDocuments({ gender: "Other" }),
  ]);
  return {
    items: JSON.parse(JSON.stringify(items)) as AccomItem[],
    total,
    maleCount,
    femaleCount,
    otherCount,
  };
}

const GENDER_CHIP: Record<string, string> = {
  Male:   "bg-[#d9efe9]   text-[#0f6b63]   border-[#0f6b63]/40",
  Female: "bg-[#ffe0d6]  text-[#c8421f]  border-[#c8421f]/40",
  Other:  "bg-[#f6efdf] text-[#1c1812]/75 border-[#1c1812]/20",
};

const GENDER_BORDER: Record<string, string> = {
  Male:   "border-l-[#0f6b63]",
  Female: "border-l-[#c8421f]",
  Other:  "border-l-[#1c1812]/30",
};

function AccomRow({ item }: { item: AccomItem }) {
  const border = GENDER_BORDER[item.gender ?? ""] ?? "border-l-[#e9a11a]";
  const chip   = GENDER_CHIP[item.gender   ?? ""] ?? "bg-[#f6efdf] text-[#1c1812]/75 border-[#1c1812]/20";
  return (
    <div className={`bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] border-l-[6px] ${border} rounded-2xl px-4 py-3.5 flex items-start gap-3`}>
      <div className="w-7 h-7 rounded-full bg-[#fde9a8] flex items-center justify-center text-xs font-bold text-[#0f6b63] shrink-0">
        {(item.userId?.fullName ?? "?")[0]?.toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-[#1c1812]">{item.userId?.fullName ?? "—"}</p>
          {item.gender && (
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border shrink-0 ${chip}`}>
              {item.gender}
            </span>
          )}
        </div>
        <p className="text-xs text-[#1c1812]/65">{item.userId?.email ?? "—"}</p>
        <div className="flex items-center gap-3 mt-1 flex-wrap">
          {item.userId?.mobileNumber && (
            <span className="flex items-center gap-1 text-xs text-[#1c1812]/65">
              <Phone className="h-3 w-3 shrink-0" /> {item.userId.mobileNumber}
            </span>
          )}
          {item.universityName && (
            <span className="flex items-center gap-1 text-xs text-[#1c1812]/65">
              <Building2 className="h-3 w-3 shrink-0" /> {item.universityName}
            </span>
          )}
          {item.arrivalTime && (
            <span className="flex items-center gap-1 text-xs text-[#1c1812]/65">
              <Calendar className="h-3 w-3 shrink-0" />
              {new Date(item.arrivalTime).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              {" → "}
              {item.departureTime ? new Date(item.departureTime).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"}
            </span>
          )}
        </div>
        {item.additionalDetails && (
          <p className="text-xs text-[#1c1812]/65 mt-0.5 line-clamp-2">{item.additionalDetails}</p>
        )}
      </div>
    </div>
  );
}

function GroupBlock({ groupName, members }: { groupName: string; members: AccomItem[] }) {
  return (
    <div className="rounded-2xl bg-white overflow-hidden border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#1c1812]/30 bg-[#f6efdf]">
        <Users className="h-3.5 w-3.5 text-[#0f6b63] shrink-0" />
        <p className="text-xs font-semibold text-[#0f6b63]">{groupName}</p>
        <span className="ml-auto text-[10px] text-[#0f6b63]/70 font-medium">
          {members.length} member{members.length !== 1 ? "s" : ""}
        </span>
      </div>
      <div className="p-3 space-y-2">
        {members.map((item) => <AccomRow key={item._id} item={item} />)}
      </div>
    </div>
  );
}

export default async function DevAccommodationPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; gender?: string }>;
}) {
  const user = await getUser();
  if (!user || user.role !== "DEV_ADMIN") redirect("/dashboard");

  const { page: rawPage, gender = "" } = await searchParams;
  const page = Math.max(1, parseInt(rawPage ?? "1"));
  const limit = 25;

  const { items, total, maleCount, femaleCount, otherCount } = await getData(page, limit, gender)
    .catch(() => ({ items: [], total: 0, maleCount: 0, femaleCount: 0, otherCount: 0 }));
  const totalPages = Math.ceil(total / limit);

  // Groups are formed from the current page only — a group split across
  // pages will appear partially on each page it has members on.
  const groups = new Map<string, AccomItem[]>();
  const solo: AccomItem[] = [];
  for (const item of items) {
    const g = item.groupName?.trim();
    if (g) {
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g)!.push(item);
    } else {
      solo.push(item);
    }
  }

  return (
    <div className="">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-7">

        {/* Header */}
        <div className="flex items-center flex-wrap justify-between gap-x-4 gap-y-3">
          <div>
            <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">Accommodation</TicketTitle>
            <p className="text-xs text-[#1c1812]/65 mt-0.5">
              {total} {gender ? `${gender.toLowerCase()} ` : ""}request{total !== 1 ? "s" : ""}
            </p>
          </div>
          <a href={`/api/export/accommodation${gender ? `?gender=${gender}` : ""}`} className="h-10 rounded-xl border-2 border-[#1c1812] bg-white px-4 text-sm font-bold leading-[2.25rem] text-[#1c1812] shadow-[0_2px_0_#1c1812] hover:bg-[#f6efdf]">
            Download Excel
          </a>
        </div>

        {/* filter by gender */}
        <nav aria-label="Filter by gender" className="flex flex-wrap gap-2">
          {[["", "Everyone"], ...GENDERS.map((g) => [g, g])].map(([value, label]) => {
            const on = gender === value;
            return (
              <Link key={label} href={`/dev/accommodation${value ? `?gender=${value}` : ""}`} aria-current={on ? "page" : undefined}
                className={`rounded-full border-2 border-[#1c1812] px-3 py-1 text-sm font-bold transition ${on ? "bg-[#1c1812] text-[#f5c928]" : "bg-white text-[#1c1812] hover:bg-[#f6efdf]"}`}>
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="bg-[#1c1812] border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-4 py-4">
            <p className="text-xs font-semibold text-white mb-1">Total</p>
            <p className="text-2xl font-bold text-white tabular-nums">{total}</p>
            <p className="text-xs font-medium text-white mt-1">requests</p>
          </div>
          <div className={`rounded-2xl px-4 py-4 ${maleCount > 0 ? "bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]" : "bg-[#f6efdf] border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]"}`}>
            <p className={`text-xs font-medium mb-1 ${maleCount > 0 ? "text-[#0f6b63]" : "text-[#1c1812]/65"}`}>Male</p>
            <p className={`text-2xl font-bold tabular-nums ${maleCount > 0 ? "text-[#0b4f49]" : "text-[#1c1812]/75"}`}>{maleCount}</p>
            <p className={`text-xs mt-1 ${maleCount > 0 ? "text-[#0f6b63]/70" : "text-[#1c1812]/65"}`}>participants</p>
          </div>
          <div className={`rounded-2xl px-4 py-4 ${femaleCount > 0 ? "bg-[#ffe0d6] border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]" : "bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]"}`}>
            <p className={`text-xs font-medium mb-1 ${femaleCount > 0 ? "text-[#c8421f]" : "text-[#1c1812]/65"}`}>Female</p>
            <p className={`text-2xl font-bold tabular-nums ${femaleCount > 0 ? "text-[#7a2410]" : "text-[#1c1812]/75"}`}>{femaleCount}</p>
            <p className={`text-xs mt-1 ${femaleCount > 0 ? "text-[#c8421f]/70" : "text-[#1c1812]/65"}`}>participants</p>
          </div>
          <div className={`rounded-2xl px-4 py-4 ${otherCount > 0 ? "bg-[#efe4cc] border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]" : "bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]"}`}>
            <p className="text-xs font-medium text-[#1c1812]/65 mb-1">Other</p>
            <p className="text-2xl font-bold text-[#1c1812]/75 tabular-nums">{otherCount}</p>
            <p className="text-xs text-[#1c1812]/65 mt-1">participants</p>
          </div>
        </div>

        {/* Items */}
        {items.length === 0 ? (
          <div className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] py-12 text-center">
            <Hotel className="h-8 w-8 mx-auto mb-3 text-[#1c1812]/25" />
            <p className="text-sm font-medium text-[#1c1812]/65">No accommodation requests yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Groups first */}
            {groups.size > 0 && (
              <div>
                <p className="text-xs font-medium text-[#1c1812]/65 mb-3">Groups</p>
                <div className="space-y-3">
                  {[...groups.entries()].map(([gname, members]) => (
                    <GroupBlock key={gname} groupName={gname} members={members} />
                  ))}
                </div>
              </div>
            )}

            {/* Solo / no group */}
            {solo.length > 0 && (
              <div>
                {groups.size > 0 && (
                  <p className="text-xs font-medium text-[#1c1812]/65 mb-3">Individual</p>
                )}
                <div className="space-y-2">
                  {solo.map((item) => <AccomRow key={item._id} item={item} />)}
                </div>
              </div>
            )}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-[#1c1812]/65">
              {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
            </p>
            <div className="flex items-center gap-2">
              {page > 1 ? (
                <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                  <Link href={`/dev/accommodation?page=${page - 1}${gender ? `&gender=${gender}` : ""}`}>← Prev</Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" className="h-8 text-xs" disabled>← Prev</Button>
              )}
              <span className="text-xs text-[#1c1812]/65">{page} / {totalPages}</span>
              {page < totalPages ? (
                <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                  <Link href={`/dev/accommodation?page=${page + 1}${gender ? `&gender=${gender}` : ""}`}>Next <ChevronRight className="h-3 w-3 ml-0.5" /></Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" className="h-8 text-xs" disabled>Next <ChevronRight className="h-3 w-3 ml-0.5" /></Button>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
