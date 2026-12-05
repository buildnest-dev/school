import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { dayOf, isoDay } from "@/server/extras";
import { assertSameOrigin, handle } from "@/server/http";
import { principalUserIds } from "@/server/meetings";
import { staffOf } from "@/server/portal";
import { notifyUsers } from "@/server/push";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("available") }),
  z.object({
    action: z.literal("unavailable"),
    date: isoDay,
    time: z.string().trim().min(2).max(20),
    note: z.string().trim().max(200).optional(),
  }),
  z.object({ action: z.literal("decline"), note: z.string().trim().max(200).optional() }),
  z.object({ action: z.literal("accept") }),
  z.object({ action: z.literal("cancel") }),
]);

/**
 * The person asked answers ("I am available", or "not then, but on this day and time"), and the
 * parent can accept the new time or cancel.
 */
export const PATCH = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([
    "parent",
    "teacher",
    "principal",
    "school_owner",
  ]);
  const { id } = await ctx.params;
  const b = Body.parse(await req.json());
  const m = await prisma.meetingRequest.findFirst({ where: { id, tenantId } });
  if (!m) throw new HttpError(404, "not_found", "Request not found.");

  const parent = user.role === "parent";
  if (parent) {
    if (m.parentUserId !== user.id) throw new HttpError(404, "not_found", "Request not found.");
    if (b.action !== "accept" && b.action !== "cancel")
      throw new HttpError(403, "forbidden", "Only the school can answer this request.");
  } else {
    if (b.action === "accept" || b.action === "cancel")
      throw new HttpError(403, "forbidden", "Only the parent can do that.");
    const mine =
      user.role === "teacher"
        ? m.staffId !== null && m.staffId === (await staffOf(tenantId, user.id))?.id
        : m.withRole === "principal";
    if (!mine) throw new HttpError(404, "not_found", "Request not found.");
  }
  if (["declined", "cancelled"].includes(m.status))
    throw new HttpError(409, "closed", `This request is already ${m.status}.`);

  const data =
    b.action === "available"
      ? { status: "accepted", replyDate: null, replyTime: null, replyNote: null }
      : b.action === "unavailable"
        ? {
            status: "rescheduled",
            replyDate: dayOf(b.date),
            replyTime: b.time,
            replyNote: b.note ?? null,
          }
        : b.action === "decline"
          ? { status: "declined", replyNote: b.note ?? null }
          : b.action === "accept"
            ? {
                status: "accepted",
                // The new time becomes the meeting time.
                ...(m.replyDate ? { date: m.replyDate, time: m.replyTime ?? m.time } : {}),
                replyDate: null,
                replyTime: null,
              }
            : { status: "cancelled" };
  await prisma.meetingRequest.update({ where: { id }, data });

  const day = (d: Date) => d.toISOString().slice(0, 10);
  if (parent) {
    const who =
      m.withRole === "principal"
        ? await principalUserIds(tenantId)
        : m.staffId
          ? [
              (await prisma.staff.findFirst({ where: { id: m.staffId, tenantId } }))?.userId ?? "",
            ].filter(Boolean)
          : [];
    await notifyUsers(tenantId, who, {
      title: b.action === "accept" ? "Meeting confirmed" : "Meeting request cancelled",
      body: `${m.parentName} (parent of ${m.studentName}) ${b.action === "accept" ? "accepted the time" : "cancelled the request"}.`,
      url: m.withRole === "principal" ? "/school/ptm" : "/teacher/meetings",
    });
  } else {
    const text =
      b.action === "available"
        ? `${m.withName} is available on ${day(m.date)} at ${m.time}.`
        : b.action === "unavailable"
          ? `${m.withName} is not free then. Next available: ${b.date} at ${b.time}.${b.note ? ` ${b.note}` : ""}`
          : `${m.withName} cannot meet for this request.${b.action === "decline" && b.note ? ` ${b.note}` : ""}`;
    await notifyUsers(tenantId, [m.parentUserId], {
      title: "Reply to your meeting request",
      body: text,
      url: "/parent/ptm",
    });
  }
  return NextResponse.json({ ok: true, mode: "api", message: "Saved." });
});
