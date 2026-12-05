import { prisma } from "./db";
import { dayStr } from "./extras";

type Row = Awaited<ReturnType<typeof prisma.meetingRequest.findMany>>[number];

export const meetingView = (m: Row) => ({
  id: m.id,
  studentName: m.studentName,
  parentName: m.parentName,
  withName: m.withName,
  withRole: m.withRole,
  reason: m.reason,
  date: dayStr(m.date),
  time: m.time,
  status: m.status,
  replyDate: m.replyDate ? dayStr(m.replyDate) : null,
  replyTime: m.replyTime,
  replyNote: m.replyNote,
  createdAt: m.createdAt.toISOString(),
});

/** The user ids of everyone who is the principal or owner of a school (for a heads-up). */
export async function principalUserIds(tenantId: string) {
  const rows = await prisma.membership.findMany({
    where: { tenantId, role: { in: ["principal", "school_owner"] } },
    select: { userId: true },
  });
  return rows.map((r) => r.userId);
}
