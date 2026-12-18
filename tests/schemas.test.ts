import { describe, expect, it } from "vitest";
import { demoRequestSchema } from "@/lib/schemas";
import { cn, clamp } from "@/lib/utils";

describe("demoRequestSchema", () => {
  const valid = {
    name: "Asha Rao",
    email: "asha@example.org",
    school: "Northfield Academy",
    phone: "9876543210",
    address: "12 Park Road, Pune",
    board: "CBSE",
    role: "Owner / committee",
  };

  it("accepts a complete request", () => {
    expect(demoRequestSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a bad email and empty names with friendly messages", () => {
    const result = demoRequestSchema.safeParse({ ...valid, name: "", email: "nope", school: " " });
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain("Please enter a valid email address.");
      expect(messages).toContain("Please enter your name.");
      expect(messages).toContain("Please enter your school or group name.");
    }
  });

  it("needs a board, and the name of the board when Other is chosen", () => {
    expect(demoRequestSchema.safeParse({ ...valid, board: "" }).success).toBe(false);
    expect(demoRequestSchema.safeParse({ ...valid, board: "OTHER" }).success).toBe(false);
    expect(
      demoRequestSchema.safeParse({ ...valid, board: "OTHER", boardOther: "Tagore Board" }).success,
    ).toBe(true);
  });

  it("needs a mobile number and an address", () => {
    expect(demoRequestSchema.safeParse({ ...valid, phone: "12345" }).success).toBe(false);
    expect(demoRequestSchema.safeParse({ ...valid, address: "" }).success).toBe(false);
  });

  it("rejects an unknown role", () => {
    expect(demoRequestSchema.safeParse({ ...valid, role: "Hacker" }).success).toBe(false);
  });
});

describe("utils", () => {
  it("merges conflicting tailwind classes", () => {
    expect(cn("px-2", "px-4", false && "hidden")).toBe("px-4");
  });
  it("clamps", () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-1, 0, 1)).toBe(0);
  });
});
