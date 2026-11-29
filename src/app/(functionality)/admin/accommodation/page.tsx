export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { getAccommodationCounts, getAccommodationsByGender } from "@/features/accommodation/accommodation-actions";
import { Button } from "@/components/ui/button";
import { Hotel, Building2, Calendar, Phone, Users, ChevronRight } from "lucide-react";
import Link from "next/link";
import { TicketTitle } from "@/components/indie/gold-poster";

const GENDERS = ["Male", "Female", "Other"] as const;
type Gender = (typeof GENDERS)[number];

const GENDER_CHIP: Record<Gender, string> = {
  Male:   "bg-[#d9efe9]   text-[#0f6b63]   border border-[#0f6b63]/40",
  Female: "bg-[#ffe0d6]  text-[#c8421f]  border border-[#c8421f]/40",
  Other:  "bg-[#f6efdf] text-[#1c1812]/75 border border-[#1c1812]/20",
};

const GENDER_BORDER: Record<Gender, string> = {
  Male:   "border-l-[#0f6b63]",
  Female: "border-l-[#c8421f]",
  Other:  "border-l-[#1c1812]/30",
};

const GENDER_TAB_ACTIVE: Record<Gender, string> = {
  Male:   "bg-[#0f6b63] text-white",
  Female: "bg-[#c8421f] text-white",
  Other:  "bg-[#5f574a] text-white",
};

type AccomItem = Awaited<ReturnType<typeof getAccommodationsByGender>>["rows"][number];

function AccomRow({ item }: { item: AccomItem }) {
  const u = item.user as { _id: unknown; fullName: string; email: string; mobileNumber?: string };
  const a = item.accommodation;
  const border = GENDER_BORDER[a.gender as Gender] ?? "border-l-[#1c1812]/20";
  const chip   = GENDER_CHIP[a.gender as Gender]   ?? "bg-[#f6efdf] text-[#1c1812]/75 border border-[#1c1812]/20";

  return (
    <div className={`bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] border-l-[6px] ${border} rounded-2xl px-4 py-3.5`}>
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-[#d9efe9] flex items-center justify-center text-xs font-bold text-[#0f6b63] shrink-0 mt-0.5">
          {u.fullName[0]?.toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-[#1c1812]">{u.fullName}</p>
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${chip}`}>{a.gender}</span>
          </div>
          <p className="text-xs text-[#1c1812]/65">{u.email}</p>

          <div className="flex items-center gap-4 mt-1.5 flex-wrap">
            {u.mobileNumber && (
              <span className="flex items-center gap-1 text-xs text-[#1c1812]/65">
                <Phone className="h-3 w-3 shrink-0" /> {u.mobileNumber}
              </span>
            )}
            {a.universityName && (
              <span className="flex items-center gap-1 text-xs text-[#1c1812]/65">
                <Building2 className="h-3 w-3 shrink-0" /> {a.universityName}
              </span>
            )}
            {a.arrivalTime && (
              <span className="flex items-center gap-1 text-xs text-[#1c1812]/65">
                <Calendar className="h-3 w-3 shrink-0" />
                {new Date(a.arrivalTime).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                {" → "}
                {a.departureTime ? new Date(a.departureTime).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"}
              </span>
            )}
          </div>

          {a.additionalDetails && (
            <p className="text-xs text-[#1c1812]/65 mt-1 line-clamp-2">{a.additionalDetails}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function GroupBlock({ groupName, members }: { groupName: string; members: AccomItem[] }) {
  return (
    <div className="rounded-2xl bg-white overflow-hidden border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#0f6b63]/20 bg-[#d9efe9]">
        <Users className="h-3.5 w-3.5 text-[#0f6b63] shrink-0" />
        <p className="text-xs font-semibold text-[#0b4f49]">{groupName}</p>
        <span className="ml-auto text-[10px] text-[#0f6b63]/70 font-medium">{members.length} member{members.length !== 1 ? "s" : ""}</span>
      </div>
      <div className="p-3 space-y-2">
        {members.map((item) => (
          <AccomRow key={String(item.user._id)} item={item} />
        ))}
      </div>
    </div>
  );
}

// Groups the current page's rows by groupName. Groups can only be judged
// within the page being viewed — rows with the same groupName that land on
// different pages (same gender tab, sorted by groupName) will appear as
// separate blocks rather than merging across a page boundary.
function buildGroups(items: AccomItem[]) {
  const groups = new Map<string, AccomItem[]>();
  const solo: AccomItem[] = [];
  for (const item of items) {
    const g = (item.accommodation as { groupName?: string }).groupName?.trim();
    if (g) {
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g)!.push(item);
    } else {
      solo.push(item);
    }
  }
  return { groups, solo };
}

export default async function AdminAccommodationPage({
  searchParams,
}: {
  searchParams: Promise<{ gender?: string; page?: string }>;
}) {
  const user = await getUser();
  if (!user || !["DEV_ADMIN", "MANAGEMENT_ADMIN"].includes(user.role)) redirect("/dashboard");

  const counts = await getAccommodationCounts().catch(() => ({ total: 0, male: 0, female: 0, other: 0 }));

  const { gender: rawGender, page: rawPage } = await searchParams;
  const gender: Gender = GENDERS.includes(rawGender as Gender) ? (rawGender as Gender) : "Male";
  const page = Math.max(1, parseInt(rawPage ?? "1"));
  const limit = 25;

  const { rows, total } = await getAccommodationsByGender(gender, page, limit).catch(() => ({ rows: [], total: 0 }));
  const totalPages = Math.ceil(total / limit);
  const { groups, solo } = buildGroups(rows);

  const TAB_COUNT: Record<Gender, number> = { Male: counts.male, Female: counts.female, Other: counts.other };

  return (
    <div className="">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-7">

        {/* Header */}
        <div className="flex items-center flex-wrap justify-between gap-x-4 gap-y-3">
          <div>
            <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">Accommodation</TicketTitle>
            <p className="text-xs text-[#1c1812]/65 mt-0.5">{counts.total} request{counts.total !== 1 ? "s" : ""}</p>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-[#0f6b63] border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-4 py-4">
            <p className="text-xs font-medium text-[#f3e8cf] mb-1">Total</p>
            <p className="text-2xl font-bold text-white tabular-nums">{counts.total}</p>
            <p className="text-xs text-[#f3e8cf]/80 mt-1">requests</p>
          </div>
          <div className={`rounded-2xl px-4 py-4 ${counts.male > 0 ? "bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]" : "bg-[#f6efdf] border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]"}`}>
            <p className={`text-xs font-medium mb-1 ${counts.male > 0 ? "text-[#0f6b63]" : "text-[#1c1812]/65"}`}>Male</p>
            <p className={`text-2xl font-bold tabular-nums ${counts.male > 0 ? "text-[#0b4f49]" : "text-[#1c1812]/75"}`}>{counts.male}</p>
            <p className={`text-xs mt-1 ${counts.male > 0 ? "text-[#0f6b63]/70" : "text-[#1c1812]/65"}`}>participants</p>
          </div>
          <div className={`rounded-2xl px-4 py-4 ${counts.female > 0 ? "bg-[#ffe0d6] border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]" : "bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812]"}`}>
            <p className={`text-xs font-medium mb-1 ${counts.female > 0 ? "text-[#c8421f]" : "text-[#1c1812]/65"}`}>Female</p>
            <p className={`text-2xl font-bold tabular-nums ${counts.female > 0 ? "text-[#7a2410]" : "text-[#1c1812]/75"}`}>{counts.female}</p>
            <p className={`text-xs mt-1 ${counts.female > 0 ? "text-[#c8421f]/70" : "text-[#1c1812]/65"}`}>participants</p>
          </div>
        </div>

        {counts.total === 0 ? (
          <div className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] py-12 text-center">
            <Hotel className="h-8 w-8 mx-auto mb-3 text-[#1c1812]/25" />
            <p className="text-sm font-medium text-[#1c1812]/65">No accommodation requests yet</p>
          </div>
        ) : (
          <div className=" space-y-4">

            {/* Gender tabs */}
            <div className="flex items-center gap-2">
              {GENDERS.map((g) => (
                <Link
                  key={g}
                  href={`/admin/accommodation?gender=${g}`}
                  className={`rounded-full border-2 border-[#1c1812] px-3 py-2.5 text-xs font-semibold transition-colors sm:py-1.5 ${
                    gender === g ? GENDER_TAB_ACTIVE[g] : "bg-white text-[#1c1812] hover:bg-[#f6efdf]"
                  }`}
                >
                  {g} · {TAB_COUNT[g]}
                </Link>
              ))}
            </div>

            {rows.length === 0 ? (
              <div className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] py-12 text-center">
                <p className="text-sm text-[#1c1812]/65">No {gender.toLowerCase()} requests</p>
              </div>
            ) : (
              <div className="space-y-4">
                {[...groups.entries()].map(([gname, members]) => (
                  <GroupBlock key={gname} groupName={gname} members={members} />
                ))}
                {solo.length > 0 && (
                  <div className="space-y-2">
                    {groups.size > 0 && (
                      <p className="text-[10px] font-medium text-[#1c1812]/65 uppercase tracking-wide">Individual</p>
                    )}
                    {solo.map((item) => (
                      <AccomRow key={String(item.user._id)} item={item} />
                    ))}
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
                      <Link href={`/admin/accommodation?gender=${gender}&page=${page - 1}`}>← Prev</Link>
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" className="h-8 text-xs" disabled>← Prev</Button>
                  )}
                  <span className="text-xs text-[#1c1812]/65">{page} / {totalPages}</span>
                  {page < totalPages ? (
                    <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                      <Link href={`/admin/accommodation?gender=${gender}&page=${page + 1}`}>Next <ChevronRight className="h-3 w-3 ml-0.5" /></Link>
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" className="h-8 text-xs" disabled>Next <ChevronRight className="h-3 w-3 ml-0.5" /></Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
