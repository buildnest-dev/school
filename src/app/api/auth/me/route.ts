import { NextResponse } from "next/server";
import { requireAuth } from "@/server/auth";
import { handle } from "@/server/http";
import { appSession } from "@/server/sign-in";

/** GET: who is signed in (website cookie or phone token), for the app to restore its session. */
export const GET = handle(async () => {
  const auth = await requireAuth(undefined, { mfaExempt: true });
  return NextResponse.json(await appSession(auth));
});
