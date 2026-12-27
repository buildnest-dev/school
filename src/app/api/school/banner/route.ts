import { requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { handle } from "@/server/http";

/**
 * GET: the school's own dashboard banner photo, for everyone signed in at the school (staff,
 * parents and students). 404 when the school has none, so the built-in picture is shown.
 * The address carries ?v=<file id>, so the browser may keep it until the photo changes.
 */
export const GET = handle(async () => {
  const { tenantId } = await requireTenant();
  const f = await prisma.attachment.findFirst({
    where: { tenantId, entity: "brand", entityId: "banner" },
    select: { mime: true, bytes: true },
  });
  if (!f) return new Response("Not found.", { status: 404 });
  return new Response(new Uint8Array(f.bytes), {
    headers: {
      "Content-Type": f.mime,
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
