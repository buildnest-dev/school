import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { featureOfPath, readOff } from "@/config/features";
import type { Role, SessionUser } from "@/types";
import { currentPath, isWrite } from "./context";
import { prisma } from "./db";
import { classifyHost, hostAllows, type HostInfo } from "./hosts";
import { decryptSecret } from "./secret";
import {
  approvalsMandatory,
  approvalsOn,
  deviceTrusted,
  platformStep,
  type StepResult,
} from "./approvals";
import { effectiveSubscription, isReadOnly } from "./subscription";
import { verifyCode } from "./totp";

const COOKIE = "sid";
const TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export interface Auth {
  user: SessionUser;
  sessionId: string;
  tenant?: { status: string; subscription: string };
  /** A platform user who has not turned on the authenticator app yet: they may only set it up. */
  mfaSetupRequired?: boolean;
}

/** The ZAQSA address this request came to. */
export async function currentHost(): Promise<HostInfo> {
  const h = await headers();
  return classifyHost(h.get("x-forwarded-host") ?? h.get("host"));
}

/** The session token: the phone app's `Authorization: Bearer` header, else the website's cookie. */
async function readSessionToken(): Promise<string | null> {
  const auth = (await headers()).get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    const bearer = auth.slice(7).trim();
    if (bearer) return bearer;
  }
  return (await cookies()).get(COOKIE)?.value ?? null;
}

/** Constant-ish time: compare against a dummy hash when the user is unknown so timing does not reveal accounts. */
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export async function login(
  email: string,
  password: string,
  tenantSlug?: string,
  code?: string,
  remember = false,
  opts: { mobile?: boolean } = {},
): Promise<
  | { token: string }
  | null
  | "mfa_required"
  | "mfa_invalid"
  | "school_not_live"
  | Exclude<StepResult, "ok">
> {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    include: { memberships: { include: { tenant: true } } },
  });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || !user.active) return null;
  // The phone app is for schools and families; ZAQSA team members sign in on the team site only.
  if (opts.mobile && user.isPlatformAdmin) return null;
  const host = await currentHost();
  // The wrong address looks exactly like a wrong password, so it reveals nothing about accounts.
  if (user.isPlatformAdmin && !hostAllows(host, { platform: true })) return null;
  // ZAQSA team members also need an admin at admin.zaqsa.com to approve each sign-in.
  if (user.isPlatformAdmin && !approvalsOn() && approvalsMandatory()) return null;
  // On a remembered browser no approval is asked, so a team member's own authenticator app still is.
  let askApp = !(user.isPlatformAdmin && approvalsOn());
  if (user.isPlatformAdmin && approvalsOn()) {
    askApp = await deviceTrusted(user.id);
    const step = await platformStep(user, askApp ? undefined : code, remember);
    if (step !== "ok") return step;
  }

  // Second step for people who turned on an authenticator app. A code works only once.
  if (askApp && user.totpEnabled && user.totpCipher) {
    if (!code) return "mfa_required";
    const step = verifyCode(decryptSecret(user.totpCipher), code);
    if (step === null || step <= user.totpLastStep) return "mfa_invalid";
    // Claim the code atomically, so two sign-ins racing with the same code cannot both pass.
    const claimed = await prisma.user.updateMany({
      where: { id: user.id, totpLastStep: { lt: step } },
      data: { totpLastStep: step },
    });
    if (claimed.count === 0) return "mfa_invalid";
  }

  let tenantId: string | null = null;
  if (!user.isPlatformAdmin) {
    const onTenantHost = host.kind === "school" || host.kind === "parents";
    const wantSlug = onTenantHost ? host.slug : tenantSlug;
    const m =
      (wantSlug ? user.memberships.find((x) => x.tenant.slug === wantSlug) : undefined) ??
      (onTenantHost ? undefined : user.memberships[0]);
    if (!m) return null;
    if (!hostAllows(host, { platform: false, role: m.role, slug: m.tenant.slug })) return null;
    const family = m.role === "parent" || m.role === "student";
    // Suspended: staff are locked out, families can still read their records.
    if (m.tenant.status === "suspended" && !family) return null;
    // Provisioned: the school is still being set up, so families cannot sign in yet. The password
    // was already right, so saying why reveals nothing to a stranger.
    // A school suspended before it ever went live is still not live for families.
    if (family && (m.tenant.status === "provisioned" || !m.tenant.wentLiveAt))
      return "school_not_live";
    tenantId = m.tenantId;
  }

  return { token: await startSession(user.id, tenantId) };
}

/** Creates the server-side session, sets the host-only cookie and returns the token (for the phone app). */
export async function startSession(userId: string, tenantId: string | null): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await prisma.session.create({
    data: {
      tokenHash: sha256(token),
      userId,
      tenantId,
      expiresAt: new Date(Date.now() + TTL_MS),
    },
  });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TTL_MS / 1000,
  });
  return token;
}

export async function logout() {
  const jar = await cookies();
  const token = await readSessionToken();
  if (token) await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(COOKIE);
}

/** Resolves the signed-in user from the cookie or the phone's token. The tenant always comes from the server-side session. */
export async function getAuth(): Promise<Auth | null> {
  const token = await readSessionToken();
  return token ? getAuthForToken(token) : null;
}

/** The signed-in user for a session token, with every check getAuth makes. */
export async function getAuthForToken(token: string): Promise<Auth | null> {
  const s = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: true },
  });
  if (!s || s.expiresAt < new Date() || !s.user.active) return null;
  const host = await currentHost();

  if (s.user.isPlatformAdmin) {
    if (!hostAllows(host, { platform: true })) return null;
    return {
      sessionId: s.id,
      user: {
        id: s.user.id,
        name: s.user.name,
        role: "platform_admin",
        tenantId: null,
        tenantName: null,
        title: "Platform administrator",
      },
    };
  }
  if (!s.tenantId) return null;
  const m = await prisma.membership.findUnique({
    where: { userId_tenantId: { userId: s.userId, tenantId: s.tenantId } },
    include: { tenant: true },
  });
  if (!m) return null;
  const role = m.role as Role;
  if (!hostAllows(host, { platform: false, role, slug: m.tenant.slug })) return null;
  // A suspended school's staff are signed out at once; families can still read their records.
  if (m.tenant.status === "suspended" && role !== "parent" && role !== "student") return null;
  // Families never get in before the school has gone live, even with a session from earlier.
  if (
    (role === "parent" || role === "student") &&
    (m.tenant.status === "provisioned" || !m.tenant.wentLiveAt)
  )
    return null;
  // Owners and principals must use the authenticator app once the school's server has this switched
  // on (REQUIRE_PRIVILEGED_MFA=1); until they set it up they can only open the setup screen.
  const mfaSetupRequired =
    process.env.REQUIRE_PRIVILEGED_MFA === "1" &&
    (role === "school_owner" || role === "principal") &&
    !s.user.totpEnabled;
  return {
    sessionId: s.id,
    ...(mfaSetupRequired ? { mfaSetupRequired: true } : {}),
    tenant: {
      status: m.tenant.status,
      subscription: effectiveSubscription(m.tenant),
    },
    user: {
      id: s.user.id,
      name: m.displayName?.trim() || s.user.name,
      role,
      tenantId: m.tenantId,
      tenantName: m.tenant.name,
      title: role.replace(/_/g, " "),
      disabledFeatures: readOff(m.tenant.disabledFeatures),
    },
  };
}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Use at the top of every route: 401 when signed out, 403 when the role is not allowed. */
export async function requireAuth(roles?: Role[], opts?: { mfaExempt?: boolean }) {
  const a = await getAuth();
  if (!a) throw new HttpError(401, "unauthenticated", "Please sign in.");
  if (a.mfaSetupRequired && !opts?.mfaExempt)
    throw new HttpError(
      403,
      "mfa_setup_required",
      "Turn on the authenticator app to continue. Platform accounts must use it.",
    );
  if (roles && !roles.includes(a.user.role))
    throw new HttpError(403, "forbidden", "You do not have access to this.");
  return a;
}

/** Same as requireAuth but also guarantees a tenant (school) context. */
export async function requireTenant(roles?: Role[]) {
  const a = await requireAuth(roles);
  if (!a.user.tenantId)
    throw new HttpError(403, "forbidden", "This action needs a school account.");
  const feature = featureOfPath(currentPath());
  if (feature && a.user.disabledFeatures?.includes(feature))
    throw new HttpError(
      403,
      "feature_off",
      "This feature is not switched on for your school. Please ask ZAQSA.",
    );
  if (a.tenant) {
    const family = a.user.role === "parent" || a.user.role === "student";
    // A school whose plan has ended is paused for its staff, even in tabs that were already open.
    // Only the records export and the plan status stay open, so the school can take its data.
    // Families keep working (for example paying fees) even when the school's own plan has lapsed.
    if (!family && isReadOnly(a.tenant.subscription as Parameters<typeof isReadOnly>[0])) {
      const path = currentPath();
      if (!path.startsWith("/school/export") && !path.startsWith("/school/status"))
        throw new HttpError(
          402,
          "plan_paused",
          "This school's plan has ended, so access is paused. Ask ZAQSA to renew it. You can still export your records.",
        );
    }
    if (isWrite() && a.tenant.status === "suspended")
      throw new HttpError(403, "school_suspended", "This school's account is suspended.");
  }
  return { ...a, tenantId: a.user.tenantId };
}
