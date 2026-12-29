import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, login } from "@/server/auth";
import { assertSameOrigin, clearThrottle, handle, refundThrottle, throttle } from "@/server/http";

const Body = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  school: z.string().optional(),
  /** 6-digit code from the authenticator app, for accounts that turned it on. */
  code: z.string().trim().optional(),
  /** Team members: keep this browser signed in without asking for a code for 30 days. */
  remember: z.boolean().optional(),
});

export const POST = handle(async (req: Request) => {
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
  const ok = await login(body.email, body.password, body.school, body.code, body.remember);
  // A right password is not a guess: give it back, so a school behind one address is not blocked.
  if (
    ok === true ||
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
  if (!ok) throw new HttpError(401, "invalid_credentials", "Email or password is incorrect.");
  await clearThrottle(key);
  await clearThrottle(`login-email|${email}`);
  return NextResponse.json({ ok: true });
});
