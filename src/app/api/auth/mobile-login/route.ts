import { NextResponse } from "next/server";
import { getAuthForToken, HttpError } from "@/server/auth";
import { handle } from "@/server/http";
import { appSession, signIn } from "@/server/sign-in";

/**
 * Phone app sign-in. The same checks as the website (limits, authenticator code, school status),
 * but ZAQSA team accounts are refused, and the session token is returned for the app to send
 * back as `Authorization: Bearer <token>`.
 */
export const POST = handle(async (req: Request) => {
  const token = await signIn(req, { mobile: true });
  const auth = await getAuthForToken(token);
  if (!auth) throw new HttpError(401, "invalid_credentials", "Email or password is incorrect.");
  return NextResponse.json({ ok: true, token, ...(await appSession(auth)) });
});
