import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { classifyHost } from "@/server/hosts";
import { handle } from "@/server/http";

/**
 * GET ?host=greenvalley.school.zaqsa.com: tells the front end which school an address belongs to
 * and which site to show (staff or parents). It reveals only the school's name and whether it is
 * open, so it is safe to call before sign-in.
 * Off unless PUBLIC_RESOLVE_HOST=1: no screen of this app calls it, and it names any school.
 */
export const GET = handle(async (req: Request) => {
  if (process.env.PUBLIC_RESOLVE_HOST !== "1")
    return NextResponse.json({ code: "not_found", message: "Unknown address." }, { status: 404 });
  const h = classifyHost(new URL(req.url).searchParams.get("host"));
  const notFound = NextResponse.json(
    { code: "not_found", message: "Unknown address." },
    { status: 404 },
  );
  if (h.kind !== "school" && h.kind !== "parents") return notFound;
  const t = await prisma.tenant.findUnique({ where: { slug: h.slug } });
  if (!t) return notFound;
  const kind = h.kind;
  return NextResponse.json({
    kind,
    slug: t.slug,
    name: t.name,
    // Families cannot sign in until the school is live; staff can while it is being set up.
    open: t.status === "live" || (kind === "school" && t.status === "provisioned"),
  });
});
