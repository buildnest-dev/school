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
const SLOTS = [
  "logo",
  // Photo on the dashboard welcome banner; served apart from this answer (see /school/banner).
  "banner",
  "principal-sign",
  "cert-bonafide",
  "cert-character",
  "cert-transfer",
  "cert-study",
  // Signatures and stamps
  "vice-principal-sign",
  "exam-controller-sign",
  "accountant-sign",
  "librarian-sign",
  "school-stamp",
  "accountant-stamp",
  "librarian-stamp",
  "other-stamp",
  // Designs the school's own printed papers are written onto
  "tpl-report-card",
  "tpl-marksheet",
  "tpl-admit-card",
  "tpl-fee-receipt",
  "tpl-id-card",
  "tpl-merit",
  "tpl-appreciation",
  "tpl-letterhead",
];
/** A class teacher's signature is kept per section: class-sign-<section id>. */
const CLASS_SIGN = /^class-sign-[A-Za-z0-9_-]{6,40}$/;

/** The banner's focus is kept in its file name ("banner:left"), so no extra column is needed. */
const bannerFocus = (name: string) => {
  const f = name.split(":")[1];
  return f === "left" || f === "right" ? f : "center";
};

const asUrl = (mime: string, bytes: Uint8Array) =>
  `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;

export const GET = handle(async (req: Request) => {
  const { tenantId } = await requireTenant();
  // ?extras=1: every uploaded stamp, signature and design, for the Settings page only (the other
  // screens ask for the small answer below).
  if (new URL(req.url).searchParams.get("extras")) {
    const only = new URL(req.url).searchParams.get("slots")?.split(",").filter(Boolean);
    const all = await prisma.attachment.findMany({
      where: { tenantId, entity: "brand", ...(only ? { entityId: { in: only } } : {}) },
    });
    return NextResponse.json({
      files: Object.fromEntries(all.map((f) => [f.entityId, asUrl(f.mime, f.bytes)])),
    });
  }
  const [tenant, files, banner] = await Promise.all([
    prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } }),
    // Every screen asks for this, so the banner photo's bytes stay out of it.
    prisma.attachment.findMany({
      where: { tenantId, entity: "brand", entityId: { not: "banner" } },
    }),
    prisma.attachment.findFirst({
      where: { tenantId, entity: "brand", entityId: "banner" },
      select: { id: true, name: true },
    }),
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
    brandColor: tenant.brandColor,
    logo: slot("logo"),
    banner: banner ? { v: banner.id, focus: bannerFocus(banner.name) } : null,
    principalSign: slot("principal-sign"),
    templates: Object.fromEntries(
      ["bonafide", "character", "transfer", "study"].map((t) => [t, slot(`cert-${t}`)]),
    ),
  });
});

const Body = z.object({
  slot: z.string().refine((s) => SLOTS.includes(s) || CLASS_SIGN.test(s), "Unknown slot"),
  /** Base64 image; empty to remove. */
  data: z.string().max(1_500_000),
  /** Banner only: which side of the photo stays in view when it is cropped. */
  focus: z.enum(["left", "center", "right"]).optional(),
});

export const PUT = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant(["school_owner", "principal"]);
  const b = Body.parse(await req.json());
  if (CLASS_SIGN.test(b.slot)) {
    const sec = await prisma.section.findFirst({
      where: { id: b.slot.slice("class-sign-".length), class: { tenantId } },
    });
    if (!sec) throw new HttpError(404, "not_found", "Section not found.");
  }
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
        name: b.slot === "banner" ? `banner:${b.focus ?? "center"}` : b.slot,
        mime,
        size: bytes.length,
        bytes: new Uint8Array(bytes),
        uploadedById: user.id,
      },
    });
  }
  return NextResponse.json({ ok: true, message: b.data ? "Saved." : "Removed." });
});

const ColourBody = z.object({
  // Only #rrggbb: the value goes into a CSS custom property, so nothing else may get through.
  brandColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Choose a colour like #1d9669.")
    .nullable(),
});

/** PATCH: sets the school's own colour (or null for the ZAQSA green). */
export const PATCH = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant(["school_owner", "principal"]);
  const { brandColor } = ColourBody.parse(await req.json());
  await prisma.$transaction([
    prisma.tenant.update({
      where: { id: tenantId },
      data: { brandColor: brandColor?.toLowerCase() ?? null },
    }),
    prisma.auditLog.create({
      data: {
        tenantId,
        userId: user.id,
        action: "brand.colour",
        entity: "tenant",
        entityId: tenantId,
      },
    }),
  ]);
  return NextResponse.json({ ok: true, mode: "api", message: "School colour saved." });
});
