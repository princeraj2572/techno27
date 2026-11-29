// Server-side permission checks for server actions. Who the caller is always comes from the
// login cookie (getUser), never from an id the browser sends: anything exported from a
// "use server" file can be called directly by anyone who finds its action id.
import { getUser } from "@/features/users/user-actions";
import type { UserRole } from "@/features/users/user.model";

export const STAFF: UserRole[] = ["DEV_ADMIN", "MANAGEMENT_ADMIN"];

export async function requireUser() {
  const me = await getUser();
  if (!me) throw new Error("Please sign in again.");
  return me;
}

export async function requireRole(...roles: UserRole[]) {
  const me = await requireUser();
  if (!roles.includes(me.role)) throw new Error("You don't have permission to do this.");
  return me;
}

/** The signed-in user themselves (matched by email), or staff. */
export async function requireSelfOrStaff(email: string) {
  const me = await requireUser();
  if (me.email.toLowerCase() !== email.trim().toLowerCase() && !STAFF.includes(me.role)) {
    throw new Error("You don't have permission to do this.");
  }
  return me;
}
