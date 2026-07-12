import { NextResponse } from "next/server";
import { Role } from "@/lib/constants";
import { getSession } from "@/lib/auth";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface AuthedUser {
  id: string;
  name: string;
  username: string;
  role: Role;
  teamId: string | null;
}

/**
 * Resolves the current session user, throwing a 401 ApiError when absent.
 * Use inside API route handlers; catch ApiError in the route to produce a JSON response.
 */
export async function requireUser(): Promise<AuthedUser> {
  const session = await getSession();
  if (!session?.user) {
    throw new ApiError(401, "ابتدا وارد سیستم شوید.");
  }
  return session.user as AuthedUser;
}

/** Requires the user to have one of the given roles, else throws a 403 ApiError. */
export async function requireRole(...roles: Role[]): Promise<AuthedUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    throw new ApiError(403, "شما اجازه دسترسی به این عملیات را ندارید.");
  }
  return user;
}

/**
 * Requires the user to be a TEAM_LEAD belonging to the given teamId (or an ADMIN,
 * which is allowed everywhere). Returns 403 for any other case — this is the
 * single point enforcing "team lead can only touch their own team's data".
 */
export async function requireTeamWriteAccess(teamId: string): Promise<AuthedUser> {
  const user = await requireUser();
  if (user.role === "ADMIN") return user;
  if (user.role === "TEAM_LEAD" && user.teamId === teamId) return user;
  throw new ApiError(403, "شما فقط اجازه ثبت چک‌این برای تیم خود را دارید.");
}

export function handleApiError(err: unknown) {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err && typeof err === "object" && "issues" in err) {
    // zod error
    return NextResponse.json({ error: "داده ارسالی نامعتبر است.", details: (err as any).issues }, { status: 400 });
  }
  console.error(err);
  return NextResponse.json({ error: "خطای غیرمنتظره سرور." }, { status: 500 });
}
