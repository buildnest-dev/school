import { NextResponse } from "next/server";
import { handle } from "@/server/http";
import { signIn } from "@/server/sign-in";

/** Website sign-in: sets the session cookie. */
export const POST = handle(async (req: Request) => {
  await signIn(req);
  return NextResponse.json({ ok: true });
});
