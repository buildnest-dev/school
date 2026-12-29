import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { readOff } from "@/config/features";
import { HttpError, startSession } from "@/server/auth";
import { prisma } from "@/server/db";
import { clearThrottle, handle, throttle } from "@/server/http";
import { decryptSecret } from "@/server/secret";
import { effectiveSubscription } from "@/server/subscription";
import { verifyCode } from "@/server/totp";
import type { Role } from "@/types";

const Body = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  school: z.string().trim().min(1).optional(),
  /** Optional 6-digit code from authenticator app, if enabled. */
  code: z.string().trim().optional(),
});

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export const POST = handle(async (req: Request) => {
  const body = Body.parse(await req.json());
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const email = body.email.trim().toLowerCase();
  const key = `mobile|${email}|${ip}`;

  await throttle(`login-email|${email}`, 25, 15 * 60_000);
  await throttle(`login-ip|${ip}`, 60, 10 * 60_000);
  await throttle(key);

  const user = await prisma.user.findUnique({
    where: { email },
    include: { memberships: { include: { tenant: true } } },
  });

  const ok = await bcrypt.compare(body.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || !user.active || user.isPlatformAdmin) {
    throw new HttpError(401, "invalid_credentials", "Email or password is incorrect.");
  }

  // Verify 2FA if enabled for this account
  if (user.totpEnabled && user.totpCipher) {
    if (!body.code) {
      throw new HttpError(
        401,
        "mfa_required",
        "Enter the 6-digit code from your authenticator app.",
      );
    }
    const step = verifyCode(decryptSecret(user.totpCipher), body.code);
    if (step === null || step <= user.totpLastStep) {
      throw new HttpError(401, "mfa_invalid", "That code is not valid. Try the next one.");
    }
    await prisma.user.update({ where: { id: user.id }, data: { totpLastStep: step } });
  }

  const membership =
    (body.school
      ? user.memberships.find((x) => x.tenant.slug === body.school!.toLowerCase())
      : undefined) ?? (body.school ? undefined : user.memberships[0]);

  if (!membership) {
    throw new HttpError(401, "invalid_credentials", "Email, school code, or password is incorrect.");
  }

  const role = membership.role as Role;
  const family = role === "parent" || role === "student";

  if (membership.tenant.status === "suspended" && !family) {
    throw new HttpError(403, "school_suspended", "This school's account is suspended.");
  }
  if (membership.tenant.status === "provisioned" && family) {
    throw new HttpError(
      403,
      "school_not_live",
      "Your password is correct, but this school is not live yet. Please ask the school.",
    );
  }

  const token = await startSession(user.id, membership.tenantId);

  await clearThrottle(key);
  await clearThrottle(`login-email|${email}`);

  return NextResponse.json({
    ok: true,
    token,
    tenant: {
      status: membership.tenant.status,
      subscription: effectiveSubscription(membership.tenant),
    },
    user: {
      id: user.id,
      name: user.name,
      role,
      tenantId: membership.tenantId,
      tenantName: membership.tenant.name,
      tenantSlug: membership.tenant.slug,
      title: role.replace(/_/g, " "),
      disabledFeatures: readOff(membership.tenant.disabledFeatures),
    },
  });
});
