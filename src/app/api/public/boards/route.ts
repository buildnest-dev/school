import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { handle } from "@/server/http";

/** The list of boards a school can pick on the public demo form. Names only; no login needed. */
export const GET = handle(async () => {
  const boards = await prisma.board.findMany({
    where: { kind: { not: "custom" } },
    orderBy: [{ kind: "asc" }, { name: "asc" }],
    select: { code: true, name: true, kind: true },
  });
  return NextResponse.json({ boards });
});
