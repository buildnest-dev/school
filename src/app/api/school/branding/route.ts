import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { readFile } from "@/server/attachments";
import { prisma } from "@/server/db";
import { assertSameOrigin, handle } from "@/server/http";

/**
 * The school's name, address and logo, plus the certificate designs the school has uploaded. They
 * are printed on receipts, fee bills, report cards, certificates and ID cards. Files are stored as
 * attachments (entity "brand") so no extra table is needed; images only, 1 MB at most.
 */
const SLOTS = ["logo", "principal-sign", "cert-bonafide", "cert-character", "cert-transfer", "cert-study"];

const asUrl = (mime: string, bytes: Uint8Array) =>
  `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;

export const GET = handle(async () => {
  const { tenantId } = await requireTenant();
  const [tenant, files] = await Promise.all([
    prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } }),
    prisma.attachment.findMany({ where: { tenantId, entity: "brand" } }),
  ]);
  const slot = (id: string) => {
    const f = files.find((x) => x.entityId === id);
    return f ? asUrl(f.mime, f.bytes) : null;
  };
  return NextResponse.json({
    name: tenant.name,
    address: tenant.address,
    phone: tenant.phone,
    email: tenant.email,
    udiseCode: tenant.udiseCode,
    logo: slot("logo"),
    principalSign: slot("principal-sign"),
    templates: Object.fromEntries(
      ["bonafide", "character", "transfer", "study"].map((t) => [t, slot(`cert-${t}`)]),
    ),
  });
});

const Body = z.object({
  slot: z.enum(SLOTS as [string, ...string[]]),
  /** Base64 image; empty to remove. */
  data: z.string().max(1_500_000),
});

export const PUT = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant(["school_owner", "principal"]);
  const b = Body.parse(await req.json());
  await prisma.attachment.deleteMany({ where: { tenantId, entity: "brand", entityId: b.slot } });
  if (b.data) {
    const { bytes, mime } = readFile(b.data);
    if (mime === "application/pdf")
      throw new HttpError(422, "image_only", "Upload a JPEG or PNG picture.");
    await prisma.attachment.create({
      data: {
        tenantId,
        entity: "brand",
        entityId: b.slot,
        name: b.slot,
        mime,
        size: bytes.length,
        bytes: new Uint8Array(bytes),
        uploadedById: user.id,
      },
    });
  }
  return NextResponse.json({ ok: true, message: b.data ? "Saved." : "Removed." });
});
