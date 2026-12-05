import { NextResponse } from "next/server";
import { HttpError, requireTenant } from "@/server/auth";
import { buildSnapshot, certInclude, certView } from "@/server/certificates";
import { prisma } from "@/server/db";
import { handle } from "@/server/http";

/** One certificate. The printable document is included once it has been issued. */
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { tenantId, user } = await requireTenant(["school_owner", "principal", "parent"]);
  const c = await prisma.certificate.findFirst({
    where: {
      id: (await ctx.params).id,
      tenantId,
      ...(user.role === "parent" ? { student: { guardian: { userId: user.id } } } : {}),
    },
    include: certInclude,
  });
  if (!c) throw new HttpError(404, "not_found", "Certificate not found.");
  // An issued certificate that has no stored text (for example a sample row) is completed from
  // the student's current record, so "View and print" always has something to show.
  if (c.status === "issued" && !c.data) {
    const data = JSON.stringify(
      await buildSnapshot(tenantId, c.studentId, c.purpose, { conduct: "good" }),
    );
    const serialNo = c.serialNo ?? `${c.type.slice(0, 3).toUpperCase()}/${new Date().getUTCFullYear()}/${c.id.slice(-4)}`;
    await prisma.certificate.update({
      where: { id: c.id },
      data: { data, serialNo, issuedOn: c.issuedOn ?? new Date() },
    });
    return NextResponse.json(
      certView({ ...c, data, serialNo, issuedOn: c.issuedOn ?? new Date() }, true),
    );
  }
  return NextResponse.json(certView(c, true));
});
