import { NextResponse } from "next/server";
import { z } from "zod";
import { createLogin, originOf, type LoginRole } from "@/server/accounts";
import { requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { assertSameOrigin, handle } from "@/server/http";
import { checkPeopleCsv, LOGIN_ROLE_FOR_STAFF } from "@/server/people-import";
import { nextEmployeeNo } from "@/server/staff";

const MANAGE = ["school_owner", "principal", "hr"] as const;

const Body = z.object({
  csv: z.string().min(10).max(1_000_000),
  /** false: only check the rows. true: save the good rows. */
  commit: z.boolean().default(false),
  /** With commit: also send a private invite to each person who has an e-mail and a login role. */
  invite: z.boolean().default(false),
});

/**
 * "Add people": a staff list from a CSV. First a check that lists problems line by line; then, with
 * commit, the good rows become staff records and (if asked) each person is invited by e-mail to
 * choose their own password. A principal login can only be sent by the owner. Parents and students
 * come in with the student list, where each child is linked to their family.
 */
export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([...MANAGE]);
  const b = Body.parse(await req.json());
  const r = await checkPeopleCsv(tenantId, b.csv, user.role);
  if ("fatal" in r)
    return NextResponse.json({ code: "bad_file", message: r.fatal }, { status: 422 });
  const summary = {
    ok: true,
    mode: "api",
    total: r.total,
    valid: r.rows.length,
    invalid: r.errors.length,
    errors: r.errors.slice(0, 100),
    sample: r.rows.slice(0, 5).map((x) => ({ line: x.line, name: x.name, role: x.role })),
  };
  if (!b.commit) return NextResponse.json({ ...summary, canCommit: r.rows.length > 0 });

  const tenant = await prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } });
  let created = 0;
  let invited = 0;
  const notInvited: { name: string; why: string }[] = [];
  for (const p of r.rows) {
    let staffId = "";
    for (let attempt = 0; attempt < 3 && !staffId; attempt++) {
      try {
        const s = await prisma.staff.create({
          data: {
            tenantId,
            employeeNo: await nextEmployeeNo(tenantId),
            name: p.name,
            role: p.role,
            designation: p.designation,
            department: p.department,
            qualification: p.qualification,
            phone: p.phone,
            email: p.email,
            joinedOn: p.joinedOn ? new Date(`${p.joinedOn}T00:00:00.000Z`) : null,
          },
        });
        staffId = s.id;
      } catch (e) {
        if ((e as { code?: string }).code !== "P2002" || attempt === 2) throw e;
      }
    }
    created++;
    if (!b.invite) continue;
    const role = LOGIN_ROLE_FOR_STAFF[p.role];
    if (!p.email) notInvited.push({ name: p.name, why: "no e-mail" });
    else if (!role) notInvited.push({ name: p.name, why: "this role has no login" });
    else if (role === "principal" && user.role !== "school_owner")
      notInvited.push({ name: p.name, why: "only the owner can invite a principal" });
    else
      try {
        const { userId } = await createLogin(tenantId, tenant.name, {
          email: p.email,
          name: p.name,
          role: role as LoginRole,
          origin: originOf(req),
        });
        await prisma.staff.update({ where: { id: staffId }, data: { userId } });
        invited++;
      } catch (e) {
        notInvited.push({ name: p.name, why: e instanceof Error ? e.message : "could not invite" });
      }
  }
  await prisma.auditLog.create({
    data: {
      tenantId,
      userId: user.id,
      action: "people.import",
      entity: "staff",
      entityId: `${created} added, ${invited} invited`.slice(0, 80),
    },
  });
  return NextResponse.json(
    {
      ...summary,
      created,
      invited,
      notInvited,
      message: `${created} people added${b.invite ? `, ${invited} invited by e-mail` : ""}.`,
    },
    { status: 201 },
  );
});
