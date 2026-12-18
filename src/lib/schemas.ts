import { z } from "zod";

export const ROLE_OPTIONS = [
  "Owner / committee",
  "Principal / administrator",
  "Teacher / coordinator",
  "Accounts / office staff",
  "Other",
] as const;

export const demoRequestSchema = z
  .object({
    name: z.string().trim().min(2, "Please enter your name."),
    email: z.string().trim().email("Please enter a valid email address."),
    school: z.string().trim().min(2, "Please enter your school or group name."),
    phone: z
      .string()
      .trim()
      .regex(/^(\+91[\s-]?|0)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
    address: z.string().trim().min(5, "Please enter the school address.").max(300),
    board: z.string().min(1, "Please choose your board."),
    boardOther: z.string().trim().max(80).optional(),
    role: z.enum(ROLE_OPTIONS),
  })
  .refine((v) => v.board !== "OTHER" || (v.boardOther ?? "").trim().length >= 2, {
    path: ["boardOther"],
    message: "Type the name of your board.",
  });
export type DemoRequest = z.infer<typeof demoRequestSchema>;
