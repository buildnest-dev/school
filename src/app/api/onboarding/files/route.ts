import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import {
  BULK_CATEGORIES,
  BULK_ROLES,
  bulkKey,
  MAX_BULK_FILES,
  readBulkFile,
} from "@/server/bulk-files";
import { prisma } from "@/server/db";
import { dayStr } from "@/server/homework";
import { assertSameOrigin, handle, throttle } from "@/server/http";

/** Every bulk file the school has uploaded (newest first), with who added it. */
export const GET = handle(async () => {
  const { tenantId } = await requireTenant([...BULK_ROLES]);
  const rows = await prisma.attachment.findMany({
    where: { tenantId, entity: "bulk" },
    omit: { bytes: true },
    orderBy: { createdAt: "desc" },
    take: MAX_BULK_FILES,
  });
  const users = await prisma.user.findMany({
    where: { id: { in: [...new Set(rows.map((r) => r.uploadedById))] } },
    select: { id: true, name: true },
  });
  const who = new Map(users.map((u) => [u.id, u.name]));
  return NextResponse.json({
    items: rows.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.entityId.split("|")[1] ?? "other",
      size: r.size,
      addedOn: dayStr(r.createdAt),
      addedBy: who.get(r.uploadedById) ?? "",
    })),
  });
});

const Body = z.object({
  category: z.enum(BULK_CATEGORIES),
  name: z.string().trim().min(1).max(150),
  data: z.string().min(12).max(4_400_000),
});

/** Saves one file (the page sends them one at a time). Files are kept for the school's own use. */
export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([...BULK_ROLES]);
  await throttle(`bulk|${user.id}`, 60, 10 * 60_000);
  const b = Body.parse(await req.json());
  const { bytes, mime } = readBulkFile(b.data, b.name);
  const count = await prisma.attachment.count({ where: { tenantId, entity: "bulk" } });
  if (count >= MAX_BULK_FILES)
    throw new HttpError(
      409,
      "too_many",
      `Up to ${MAX_BULK_FILES} files are kept. Remove some first.`,
    );
  await prisma.attachment.create({
    data: {
      tenantId,
      entity: "bulk",
      entityId: bulkKey(tenantId, b.category),
      name: b.name.replace(/[^\p{L}\p{N} ._()-]/gu, "_"),
      mime,
      size: bytes.length,
      bytes: new Uint8Array(bytes),
      uploadedById: user.id,
    },
  });
  await prisma.auditLog.create({
    data: {
      tenantId,
      userId: user.id,
      action: "onboarding.upload",
      entity: "attachment",
      entityId: b.name.slice(0, 80),
    },
  });
  return NextResponse.json({ ok: true, mode: "api", message: "File saved." }, { status: 201 });
});
