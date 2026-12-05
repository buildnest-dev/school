import { NextResponse } from "next/server";
import { requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { handle } from "@/server/http";

/** Who a parent can ask to meet: the principal, or any active teacher. */
export const GET = handle(async () => {
  const { tenantId } = await requireTenant(["parent"]);
  const teachers = await prisma.staff.findMany({
    where: { tenantId, role: "teacher", status: "active" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, designation: true },
  });
  return NextResponse.json([
    { id: "principal", name: "Principal", note: "" },
    ...teachers.map((t) => ({ id: t.id, name: t.name, note: t.designation ?? "Teacher" })),
  ]);
});
