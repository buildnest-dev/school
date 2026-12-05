import { HttpError } from "./auth";
import { prisma } from "./db";
import { notifyUsers } from "./push";

/** Who may start a trip and mark children: the bus helper, and the school's transport staff. */
export const BUS_DO = ["bus_helper", "transport", "school_owner", "principal"] as const;
/** Who may watch every running bus. */
export const BUS_WATCH = ["transport", "school_owner", "principal", "vice_principal"] as const;

export const DIRECTIONS = ["to_school", "to_home"] as const;
export const RIDER_STATES = [
  "waiting",
  "boarded",
  "at_school",
  "dropped",
  "left_midway",
  "absent",
] as const;

export const DIRECTION_LABEL: Record<string, string> = {
  to_school: "Morning, home to school",
  to_home: "Evening, school to home",
};
export const STATE_LABEL: Record<string, string> = {
  waiting: "Waiting for the bus",
  boarded: "On the bus",
  at_school: "Reached school",
  dropped: "Dropped at the stop",
  left_midway: "Left the bus on the way",
  absent: "Not travelling today",
};

const time = (d: Date) =>
  d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** Logins of the child's parents and of the child, to tell them about the bus. */
export async function familyUserIds(tenantId: string, studentIds: string[]) {
  const kids = await prisma.student.findMany({
    where: { tenantId, id: { in: studentIds } },
    select: { id: true, userId: true, guardian: { select: { userId: true } } },
  });
  return new Map(
    kids.map((k) => [
      k.id,
      [k.guardian?.userId, k.userId].filter((x): x is string => typeof x === "string"),
    ]),
  );
}

/** The sentence a parent reads when the child's place on the bus changes. */
export function riderMessage(name: string, state: string, direction: string, note?: string | null) {
  const at = time(new Date());
  switch (state) {
    case "boarded":
      return `${name} is on the bus (${at}).`;
    case "at_school":
      return `${name} reached school (${at}).`;
    case "dropped":
      return `${name} was dropped at the stop (${at}).`;
    case "left_midway":
      return `${name} left the bus on the way (${at}).${note ? ` ${note}` : ""}`;
    case "absent":
      return direction === "to_school"
        ? `${name} did not board the bus this morning.`
        : `${name} is not on the evening bus.`;
    default:
      return `${name}: ${STATE_LABEL[state] ?? state}.`;
  }
}

export async function notifyRider(
  tenantId: string,
  studentId: string,
  title: string,
  body: string,
) {
  const people = await familyUserIds(tenantId, [studentId]);
  await notifyUsers(tenantId, people.get(studentId) ?? [], { title, body, url: "/parent/bus" });
}

export async function tripOr404(tenantId: string, id: string) {
  const t = await prisma.busTrip.findFirst({
    where: { id, tenantId },
    include: { route: { include: { vehicle: true } } },
  });
  if (!t) throw new HttpError(404, "not_found", "Trip not found.");
  return t;
}

export const tripView = (t: {
  id: string;
  direction: string;
  status: string;
  helperName: string;
  startedAt: Date;
  endedAt: Date | null;
  lat: number | null;
  lng: number | null;
  locAt: Date | null;
  route: { id: string; name: string; vehicle: { regNo: string } | null };
}) => ({
  id: t.id,
  routeId: t.route.id,
  route: t.route.name,
  bus: t.route.vehicle?.regNo ?? "",
  direction: t.direction,
  directionLabel: DIRECTION_LABEL[t.direction] ?? t.direction,
  status: t.status,
  helper: t.helperName,
  startedAt: t.startedAt.toISOString(),
  endedAt: t.endedAt?.toISOString() ?? null,
  location:
    t.lat !== null && t.lng !== null
      ? { lat: t.lat, lng: t.lng, at: t.locAt?.toISOString() ?? null }
      : null,
});
