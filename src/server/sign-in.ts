import { z } from "zod";
import { type Auth, HttpError, login } from "./auth";
import { prisma } from "./db";
import { assertSameOrigin, clearThrottle, refundThrottle, throttle } from "./http";

const Body = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  school: z.string().optional(),
  /** 6-digit code from the authenticator app, for accounts that turned it on. */
  code: z.string().trim().optional(),
  /** Team members: keep this browser signed in without asking for a code for 30 days. */
  remember: z.boolean().optional(),
});

/**
 * Password sign-in shared by the website and the phone app: the same limits, checks and answers.
 * Returns the new session token; throws an HttpError with the reason otherwise.
 */
export async function signIn(req: Request, opts: { mobile?: boolean } = {}): Promise<string> {
  assertSameOrigin(req);
  const body = Body.parse(await req.json());
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const email = body.email.toLowerCase();
  const key = `${email}|${ip}`;
  // Three limits: this person from this address, this person from anywhere (a rotating address
  // cannot get round it), and one address trying many people.
  await throttle(`login-email|${email}`, 25, 15 * 60_000);
  await throttle(`login-ip|${ip}`, 60, 10 * 60_000);
  await throttle(key);
  const ok = await login(body.email, body.password, body.school, body.code, body.remember, opts);
  // A right password is not a guess: give it back, so a school behind one address is not blocked.
  if (
    (ok !== null && typeof ok === "object") ||
    ok === "mfa_required" ||
    ok === "school_not_live" ||
    ok === "approval_required"
  )
    await refundThrottle(`login-ip|${ip}`);
  if (ok === "mfa_required")
    throw new HttpError(401, "mfa_required", "Enter the 6-digit code from your authenticator app.");
  if (ok === "mfa_invalid")
    throw new HttpError(401, "mfa_invalid", "That code is not valid. Try the next one.");
  if (ok === "school_not_live")
    throw new HttpError(
      403,
      "school_not_live",
      "Your password is correct, but this school is not live yet. You can sign in once the school goes live. Please ask the school.",
    );
  if (ok === "approval_required")
    throw new HttpError(
      401,
      "approval_required",
      "Request sent. Ask a ZAQSA admin to approve it at admin.zaqsa.com, then enter the code they give you.",
    );
  if (typeof ok === "string" && ok.startsWith("approval_cooldown:"))
    throw new HttpError(
      429,
      "approval_cooldown",
      `That request was not approved. Try again in ${ok.split(":")[1]} minute(s).`,
    );
  if (ok === "approval_invalid")
    throw new HttpError(
      401,
      "approval_invalid",
      "That code is not valid or has expired. Start again.",
    );
  if (!ok || typeof ok !== "object")
    throw new HttpError(401, "invalid_credentials", "Email or password is incorrect.");
  await clearThrottle(key);
  await clearThrottle(`login-email|${email}`);
  return ok.token;
}

/** What the phone app reads after sign-in and on start-up: the user, the school and its state. */
export async function appSession(auth: Auth) {
  const [user, tenant] = await Promise.all([
    prisma.user.findUnique({ where: { id: auth.user.id }, select: { email: true } }),
    auth.user.tenantId
      ? prisma.tenant.findUnique({ where: { id: auth.user.tenantId }, select: { slug: true } })
      : null,
  ]);
  return {
    tenant: auth.tenant,
    user: { ...auth.user, email: user?.email, tenantSlug: tenant?.slug ?? null },
  };
}
