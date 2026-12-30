"use server";
import { connectToDatabase } from "@/lib/mongodb";
import { IUser, User } from "@/features/users/user.model";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { AUTH_COOKIE, authCookieOptions, JWT_SECRET } from "@/lib/auth";
import { createUser, SignupData } from "@/features/users/create-user";
import { withVerifiedOtp } from "@/features/users/otp.model";
import { AuditLog } from "@/features/management/auditLog.model";
import { requireRole, STAFF } from "@/lib/require-role";
import { UserError } from "@/lib/user-error";
import { literalRegex } from "@/lib/search";
import { randomUUID } from "crypto";

// Event manager and faculty logins are shared, so each works in this many places at a time.
// One more sign-in signs out the oldest, so a browser closed without signing out never blocks anyone.
const MAX_SESSIONS = 2;

/** Free the place this browser holds, if any (on sign-out, or before signing in again). */
async function endCurrentSession() {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) return;
  let decoded: { userId: string; sid?: string };
  try {
    decoded = jwt.verify(token, JWT_SECRET()) as typeof decoded;
  } catch {
    return; // expired or invalid: nothing to free
  }
  if (!decoded.sid) return;
  await connectToDatabase();
  await User.updateOne({ _id: decoded.userId }, { $pull: { sessions: decoded.sid } });
}

// Returns a result instead of throwing, for the same reason as userLogin below.
export const userSignup = async (data: SignupData): Promise<{ success: true } | { success: false; error: string }> => {
  const email = data.email.toLowerCase().trim();
  let user: IUser;
  try {
    await connectToDatabase();
    user = await withVerifiedOtp(email, "signup", () => createUser({ ...data, email }));
  } catch (e) {
    if (e instanceof UserError) return { success: false, error: e.message };
    console.error("Signup failed:", e);
    return { success: false, error: "We couldn't create your account. Check your details and try again." };
  }
  // sign them straight in (same token + cookie as userLogin)
  const token = jwt.sign({ userId: user._id, email, role: user.role }, JWT_SECRET(), { expiresIn: "1h" });
  (await cookies()).set(AUTH_COOKIE, token, authCookieOptions());
  return { success: true };
};

interface LoginData {
  email: string;
  password: string;
}

type LoginResult =
  | { success: true; user: IUser; token: string }
  | { success: false; error: string };

// Returns a result object instead of throwing for expected auth failures
// (wrong password, unknown email). Next.js sends errors *thrown* from a
// Server Action to the nearest error boundary rather than as a normal
// catchable rejection — even when the caller wraps the call in try/catch —
// which showed users a generic "Server Components render" crash screen
// instead of an inline "wrong password" message.
export const userLogin = async (loginData: LoginData): Promise<LoginResult> => {
  await connectToDatabase();

  const normalizedEmail = loginData.email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (!existingUser) return { success: false, error: "User does not exist with this email" };

  if (existingUser.password !== loginData.password) {
    return { success: false, error: "Invalid password" };
  }

  await endCurrentSession();
  const sid = existingUser.role === "EVENT_MANAGER" ? randomUUID() : undefined;
  if (sid) await User.updateOne({ _id: existingUser._id }, { $push: { sessions: { $each: [sid], $slice: -MAX_SESSIONS } } });

  const token = jwt.sign(
    { userId: existingUser._id, email: normalizedEmail, role: existingUser.role, ...(sid && { sid }) },
    JWT_SECRET(),
    { expiresIn: "1h" },
  );

  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, token, authCookieOptions());

  return JSON.parse(JSON.stringify({ success: true, user: existingUser, token }));
};

export const resetPassword = async (email: string, newPassword: string) => {
  await connectToDatabase();
  const normalizedEmail = email.toLowerCase().trim();
  if (typeof newPassword !== "string" || newPassword.length < 8) throw new Error("Password must be at least 8 characters.");
  return withVerifiedOtp(normalizedEmail, "reset", async () => {
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) throw new Error("User not found");
    user.password = newPassword;
    await user.save();
    return { success: true };
  });
};

export async function getUser(): Promise<IUser | null> {
  await connectToDatabase();
  const authToken = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!authToken) return null;

  try {
    const decoded = jwt.verify(authToken, JWT_SECRET()) as { userId: string; email: string; sid?: string };
    const user = await User.findOne({
      _id: decoded.userId,
      email: decoded.email.toLowerCase(),
    }).select("-password +sessions"); // this goes to the browser (navbar etc.)
    if (user?.role === "EVENT_MANAGER" && !user.sessions?.includes(decoded.sid)) return null; // signed out by a newer sign-in
    if (user) user.sessions = undefined; // server-only
    return JSON.parse(JSON.stringify(user));
  } catch {
    return null;
  }
}

export async function getUserById(id: string) {
  await requireRole(...STAFF);
  await connectToDatabase();
  const user = await User.findById(id).select("fullName email role mobileNumber department createdAt").lean();
  return user ? JSON.parse(JSON.stringify(user)) : null;
}

export async function searchUsers(query: string) {
  await requireRole(...STAFF);
  await connectToDatabase();
  // escaped: the text is matched literally, so a crafted search can't hang the database
  const regex = literalRegex(query);
  const users = await User.find({
    $or: [
      { fullName: regex },
      { email: regex },
      { mobileNumber: regex },
      { enrollmentNumber: regex },
      { participantId: regex },
      { collegeName: regex },
    ],
  })
    .select("-password")
    .limit(50)
    .lean();
  return JSON.parse(JSON.stringify(users));
}

export async function updateUserRole(
  targetUserId: string,
  newRole: IUser["role"],
  reason?: string,
) {
  const performer = await requireRole("DEV_ADMIN");
  await connectToDatabase();

  const target = await User.findByIdAndUpdate(
    targetUserId,
    { role: newRole, isAdmin: ["DEV_ADMIN", "MANAGEMENT_ADMIN", "EVENT_MANAGER"].includes(newRole) },
    { new: true },
  );
  if (!target) throw new Error("Target user not found");

  await new AuditLog({
    action: "ROLE_CHANGE",
    targetId: target._id,
    targetType: "User",
    performedBy: performer._id,
    reason,
    metadata: { newRole },
  }).save();

  return JSON.parse(JSON.stringify(target));
}

export async function userLogout() {
  await endCurrentSession().catch((e) => console.error("Couldn't free the session:", e)); // still sign this browser out
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE);
  return { success: true };
}

export async function getAllUsersPaginated(
  page: number = 1,
  limit: number = 25,
  filters: { branch?: unknown; department?: string; semester?: string; role?: string } = {},
) {
  await requireRole(...STAFF);
  await connectToDatabase();
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};
  if (filters.branch) filter.branch = filters.branch;
  if (filters.department) filter.department = filters.department;
  if (filters.semester) filter.semester = filters.semester;
  const ROLES = ["DEV_ADMIN", "MANAGEMENT_ADMIN", "EVENT_MANAGER", "INTERNAL_USER", "EXTERNAL_USER"];
  if (filters.role && ROLES.includes(filters.role)) filter.role = filters.role;

  const total = await User.countDocuments(filter);
  const users = await User.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .select("fullName email role mobileNumber enrollmentNumber participantId collegeName branch department semester createdAt")
    .lean();
  return JSON.parse(
    JSON.stringify({ users, total, totalPages: Math.ceil(total / limit), currentPage: page }),
  );
}
