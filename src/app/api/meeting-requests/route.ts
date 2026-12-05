import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { dayOf, isoDay, listOf } from "@/server/extras";
import { assertSameOrigin, handle } from "@/server/http";
import { meetingView, principalUserIds } from "@/server/meetings";
import { staffOf } from "@/server/portal";
import { notifyUsers } from "@/server/push";

const ROLES = ["parent", "teacher", "principal", "school_owner"] as const;

/**
 * Meeting requests. A parent sees their own; a teacher sees the ones addressed to them; the
 * principal and owner see the ones addressed to the principal.
 */
export const GET = handle(async () => {
  const { tenantId, user } = await requireTenant([...ROLES]);
  let where: Record<string, unknown>;
  if (user.role === "parent") where = { parentUserId: user.id };
  else if (user.role === "teacher") {
    const me = await staffOf(tenantId, user.id);
    where = me ? { staffId: me.id } : { id: "none" };
  } else where = { withRole: "principal" };
  const rows = await prisma.meetingRequest.findMany({
    where: { tenantId, ...where },
    orderBy: [{ createdAt: "desc" }],
  });
  return NextResponse.json(listOf(rows.map(meetingView)));
});

const Body = z.object({
  studentId: z.string().min(1),
  /** "principal", or the id of a teacher. */
  with: z.string().min(1),
  reason: z.string().trim().min(3).max(300),
  date: isoDay,
  time: z.string().trim().min(2).max(20),
});

export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant(["parent"]);
  const b = Body.parse(await req.json());
  const student = await prisma.student.findFirst({
    where: { id: b.studentId, tenantId, guardian: { userId: user.id } },
  });
  if (!student) throw new HttpError(404, "not_found", "Student not found.");
  let withName = "Principal";
  let staffId: string | null = null;
  let notify: string[] = [];
  if (b.with === "principal") notify = await principalUserIds(tenantId);
  else {
    const t = await prisma.staff.findFirst({
      where: { id: b.with, tenantId, role: "teacher", status: "active" },
    });
    if (!t) throw new HttpError(404, "not_found", "Teacher not found.");
    withName = t.name;
    staffId = t.id;
    notify = t.userId ? [t.userId] : [];
  }
  const m = await prisma.meetingRequest.create({
    data: {
      tenantId,
      studentId: student.id,
      studentName: student.name,
      parentUserId: user.id,
      parentName: user.name,
      withRole: b.with === "principal" ? "principal" : "teacher",
      staffId,
      withName,
      reason: b.reason,
      date: dayOf(b.date),
      time: b.time,
    },
  });
  await notifyUsers(tenantId, notify, {
    title: "A parent would like to meet you",
    body: `${user.name} (parent of ${student.name}) asks for ${b.date} at ${b.time}. Open Meetings to answer.`,
    url: b.with === "principal" ? "/school/ptm" : "/teacher/meetings",
  });
  return NextResponse.json(
    { ok: true, mode: "api", id: m.id, message: "Your request has been sent." },
    { status: 201 },
  );
});
