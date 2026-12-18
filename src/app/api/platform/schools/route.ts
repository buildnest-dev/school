import { NextResponse } from "next/server";
import { z } from "zod";
import { GENERIC_SCALE } from "@/data/boards";
import { TEAM_EMAIL_MESSAGE, createLogin } from "@/server/accounts";
import { HttpError } from "@/server/auth";
import { like, prisma } from "@/server/db";
import { assertSameOrigin, handle } from "@/server/http";
import { idempotent } from "@/server/idempotency";
import { PLANS, hostsFor, schoolRow, slugField, requirePlatform } from "@/server/platform";
import { personName, phone } from "@/server/validators";
import { addSchoolDomains } from "@/server/vercel-domains";

const Body = z.object({
  name: z.string().trim().min(3, "Enter the school name").max(120),
  slug: slugField,
  ownerName: personName,
  ownerEmail: z.string().trim().toLowerCase().email(),
  /** The principal gets their own invite, with a separate e-mail from the owner's. */
  principalName: personName.optional(),
  principalEmail: z.string().trim().toLowerCase().email().optional(),
  phone: phone.optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  address: z.string().trim().max(300).optional(),
  stateId: z.string().optional(),
  boardCodes: z.array(z.string().trim().toUpperCase()).max(8).default([]),
  /** A board that is not in the list: its name, typed by the team. It is added with the usual grading scale. */
  otherBoard: z.string().trim().min(2).max(80).optional(),
  /** First year label, e.g. 2026-27. The year runs 1 April to 31 March. */
  yearLabel: z.string().regex(/^\d{4}-\d{2}$/, "Use the format 2026-27"),
  plan: z.enum(PLANS).default("trial"),
  planPeriod: z.enum(["monthly", "yearly"]).default("monthly"),
  trialDays: z.number().int().min(0).max(90).default(30),
  /** First day of the plan (YYYY-MM-DD) and how many days it runs. The last active day is start + days - 1. */
  startsOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  planDays: z.number().int().min(1).max(3660).optional(),
});

/** GET /api/platform/schools: every school with its status and subscription. */
export const GET = handle(async (req: Request) => {
  await requirePlatform(["sales", "finance", "customer_success", "support"]);
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q")?.trim();
  const status = sp.get("status");
  const plan = sp.get("plan");
  const rows = await prisma.tenant.findMany({
    where: {
      ...(plan ? { plan } : {}),
      ...(q ? { OR: [{ name: like(q) }, { slug: like(q) }] } : {}),
      ...(status ? { status } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const counts = await prisma.student.groupBy({
    by: ["tenantId"],
    where: { status: "active", tenantId: { in: rows.map((r) => r.id) } },
    _count: true,
  });
  const byTenant = new Map(counts.map((c) => [c.tenantId, c._count]));
  const campusCounts = await prisma.campus.groupBy({
    by: ["tenantId"],
    where: { tenantId: { in: rows.map((r) => r.id) } },
    _count: true,
  });
  const campuses = new Map(campusCounts.map((c) => [c.tenantId, c._count]));
  const items = await Promise.all(
    rows.map(async (r) => ({
      ...(await schoolRow(r)),
      activeStudents: byTenant.get(r.id) ?? 0,
      campuses: campuses.get(r.id) ?? 0,
    })),
  );
  return NextResponse.json({ items, total: items.length });
});

/**
 * POST /api/platform/schools: creates the school's workspace in the Provisioned state, with its
 * boards, a first campus, the first academic year and an owner login (invite by e-mail).
 */
export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { user } = await requirePlatform(["customer_success"]);
  const raw: unknown = await req.json();
  const b = Body.parse(raw);

  return idempotent(req, "platform", "school.create", raw, async () => {
    if (await prisma.tenant.findUnique({ where: { slug: b.slug } }))
      throw new HttpError(409, "slug_taken", "That school address name is already used.");
    if ((b.principalName && !b.principalEmail) || (!b.principalName && b.principalEmail))
      throw new HttpError(422, "principal", "Give the principal's name and e-mail, or neither.");
    if (b.principalEmail && b.principalEmail === b.ownerEmail)
      throw new HttpError(422, "same_email", "The owner and the principal need separate e-mails.");
    if (b.principalEmail) {
      const p = await prisma.user.findUnique({ where: { email: b.principalEmail } });
      if (p?.isPlatformAdmin) throw new HttpError(422, "team_email", TEAM_EMAIL_MESSAGE);
    }
    if (b.startsOn && Number.isNaN(Date.parse(b.startsOn)))
      throw new HttpError(422, "bad_date", "That start date does not exist.");
    const owner = await prisma.user.findUnique({ where: { email: b.ownerEmail } });
    if (owner?.isPlatformAdmin) throw new HttpError(422, "team_email", TEAM_EMAIL_MESSAGE);
    if (b.otherBoard) {
      const code = `CUSTOM-${b.otherBoard
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40)}`;
      await prisma.board.upsert({
        where: { code },
        update: {},
        create: {
          code,
          name: b.otherBoard,
          kind: "custom",
          gradeScale: JSON.stringify(GENERIC_SCALE),
        },
      });
      b.boardCodes.push(code);
    }
    if (!b.boardCodes.length) throw new HttpError(422, "bad_board", "Choose a board.");
    const boards = await prisma.board.findMany({ where: { code: { in: b.boardCodes } } });
    if (boards.length !== new Set(b.boardCodes).size)
      throw new HttpError(422, "bad_board", "One of the boards is not recognised.");
    if (b.stateId && !(await prisma.state.findUnique({ where: { id: b.stateId } })))
      throw new HttpError(422, "bad_state", "Unknown state.");
    const startYear = Number(b.yearLabel.slice(0, 4));
    if (Number(b.yearLabel.slice(5)) !== (startYear + 1) % 100)
      throw new HttpError(422, "bad_year", "The year label must be consecutive, like 2026-27.");

    const tenant = await prisma.$transaction(async (tx) => {
      const t = await tx.tenant.create({
        data: {
          slug: b.slug,
          name: b.name,
          status: "provisioned",
          plan: b.plan,
          planPeriod: b.planPeriod,
          subscription: "trial",
          // A plan with a start date runs for exactly planDays and ends at the end of its last day; no
          // grace days, so access pauses the next morning.
          periodEnd:
            b.startsOn && b.planDays
              ? new Date(Date.parse(`${b.startsOn}T23:59:59Z`) + (b.planDays - 1) * 86_400_000)
              : new Date(Date.now() + b.trialDays * 86_400_000),
          graceDays: b.startsOn && b.planDays ? 0 : 7,
          phone: b.phone,
          email: b.email,
          address: b.address,
          stateId: b.stateId,
        },
      });
      for (const bd of boards)
        await tx.tenantBoard.create({
          data: { tenantId: t.id, boardId: bd.id, isDefault: bd.code === b.boardCodes[0] },
        });
      await tx.campus.create({ data: { tenantId: t.id, name: "Main campus", address: b.address } });
      await tx.academicYear.create({
        data: {
          tenantId: t.id,
          label: b.yearLabel,
          startsOn: new Date(Date.UTC(startYear, 3, 1)),
          endsOn: new Date(Date.UTC(startYear + 1, 2, 31)),
          current: true,
        },
      });
      await tx.auditLog.create({
        data: {
          tenantId: t.id,
          userId: user.id,
          action: "school.create",
          entity: "tenant",
          entityId: t.id,
        },
      });
      return t;
    });
    await createLogin(tenant.id, tenant.name, {
      email: b.ownerEmail,
      name: b.ownerName,
      role: "school_owner",
      // The owner signs in at the school's own address, not on the team site this request came from.
      origin: `https://${hostsFor(tenant.slug).school}`,
      extra: [
        `Your school has two addresses:`,
        `Staff, teachers and you: https://${hostsFor(tenant.slug).school}`,
        `Parents and students: https://${hostsFor(tenant.slug).parents} (it opens once ZAQSA makes your school live)`,
        ``,
        `After you sign in, add your principal, teachers and staff by e-mail. Each person gets their own e-mail with a link to set a password. Parents and students are added the same way.`,
      ].join("\n"),
    });
    if (b.principalName && b.principalEmail)
      await createLogin(tenant.id, tenant.name, {
        email: b.principalEmail,
        name: b.principalName,
        role: "principal",
        origin: `https://${hostsFor(tenant.slug).school}`,
      });
    const domains = await addSchoolDomains(tenant.slug);
    return {
      status: 201,
      body: { ok: true, mode: "api", school: await schoolRow(tenant), domains },
    };
  });
});
