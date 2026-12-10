import { NextResponse } from "next/server";
import { HttpError, requireTenant } from "@/server/auth";
import { BULK_ROLES } from "@/server/bulk-files";
import { prisma } from "@/server/db";
import { assertSameOrigin, handle } from "@/server/http";

type Ctx = { params: Promise<{ id: string }> };

/** The file itself, always as a download. */
export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { tenantId } = await requireTenant([...BULK_ROLES]);
  const row = await prisma.attachment.findFirst({
    where: { id: (await ctx.params).id, tenantId, entity: "bulk" },
  });
  if (!row) throw new HttpError(404, "not_found", "File not found.");
  return new Response(new Uint8Array(row.bytes), {
    headers: {
      "Content-Type": row.mime,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(row.name)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
});

export const DELETE = handle(async (req: Request, ctx: Ctx) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([...BULK_ROLES]);
  const row = await prisma.attachment.findFirst({
    where: { id: (await ctx.params).id, tenantId, entity: "bulk" },
    omit: { bytes: true },
  });
  if (!row) throw new HttpError(404, "not_found", "File not found.");
  if (row.uploadedById !== user.id && !["school_owner", "principal"].includes(user.role))
    throw new HttpError(403, "forbidden", "Only the person who added it, or the school head.");
  await prisma.attachment.delete({ where: { id: row.id } });
  return NextResponse.json({ ok: true, mode: "api", message: "File removed." });
});
