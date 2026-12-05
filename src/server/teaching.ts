import type { SessionUser } from "@/types";
import { HttpError } from "./auth";
import { prisma } from "./db";
import { weekdayOf } from "./portal";

const isManager = (u: SessionUser) => u.role === "school_owner" || u.role === "principal";

/** The signed-in teacher's active staff record, if they have one. */
async function myStaff(tenantId: string, userId: string) {
  return prisma.staff.findFirst({
    where: { tenantId, userId, role: "teacher", status: "active" },
  });
}

/**
 * A teacher may work with a class (attendance, class lists) only if the timetable has them
 * teaching it, or they are its class teacher. The owner and principal may work with any class.
 */
export async function assertTeachesSection(tenantId: string, user: SessionUser, sectionId: string) {
  if (user.role !== "teacher") return;
  const me = await myStaff(tenantId, user.id);
  if (me) {
    const [teaches, classTeacher] = await Promise.all([
      prisma.period.findFirst({ where: { tenantId, staffId: me.id, sectionId } }),
      prisma.section.findFirst({ where: { id: sectionId, tenantId, classTeacherId: me.id } }),
    ]);
    if (teaches || classTeacher) return;
  }
  throw new HttpError(403, "not_your_class", "This is not one of your classes.");
}

/** Same, but for one subject (marks, homework): they must teach that subject in that class, or be its class teacher. */
export async function assertCanAssign(
  tenantId: string,
  user: SessionUser,
  sectionId: string,
  subjectId: string,
) {
  if (isManager(user)) return;
  const me = await myStaff(tenantId, user.id);
  if (me) {
    const [teaches, classTeacher] = await Promise.all([
      prisma.period.findFirst({ where: { tenantId, staffId: me.id, sectionId, subjectId } }),
      prisma.section.findFirst({ where: { id: sectionId, tenantId, classTeacherId: me.id } }),
    ]);
    if (teaches || classTeacher) return;
  }
  throw new HttpError(
    403,
    "not_your_class",
    "You can do this only for classes and subjects you teach.",
  );
}

/**
 * Attendance is taken by the class teacher, or by the teacher who has the first period of that
 * class on that day (including a teacher covering that first period). Other subject teachers may
 * see their classes but do not take the roll. The owner and principal may take any class.
 */
export async function canTakeAttendance(
  tenantId: string,
  user: SessionUser,
  sectionId: string,
  day: string,
) {
  if (user.role !== "teacher") return true;
  const me = await myStaff(tenantId, user.id);
  if (!me) return false;
  const section = await prisma.section.findFirst({
    where: { id: sectionId, tenantId },
    select: { classTeacherId: true },
  });
  if (section?.classTeacherId === me.id) return true;
  const first = await prisma.period.findFirst({
    where: { tenantId, sectionId, day: weekdayOf(day) },
    orderBy: { slot: "asc" },
  });
  if (!first) return false;
  if (first.staffId === me.id) {
    // Covered that day by someone else? Then the cover teacher takes it instead.
    const cover = await prisma.substitution.findFirst({
      where: { tenantId, sectionId, slot: first.slot, date: new Date(`${day}T00:00:00.000Z`) },
    });
    return !cover || cover.coverStaffId === me.id;
  }
  const cover = await prisma.substitution.findFirst({
    where: {
      tenantId,
      sectionId,
      slot: first.slot,
      date: new Date(`${day}T00:00:00.000Z`),
      coverStaffId: me.id,
    },
  });
  return Boolean(cover);
}

export async function assertCanTakeAttendance(
  tenantId: string,
  user: SessionUser,
  sectionId: string,
  day: string,
) {
  if (await canTakeAttendance(tenantId, user, sectionId, day)) return;
  throw new HttpError(
    403,
    "not_first_period",
    "Attendance is taken by the class teacher or the teacher of the first period of this class.",
  );
}
