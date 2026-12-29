import { afterEach, expect, it, vi } from "vitest";

vi.mock("@/server/db", () => ({ prisma: {} }));
const { originOf } = await import("@/server/accounts");

const req = (host: string) =>
  new Request("https://x.test/api/auth/forgot-password", { headers: { "x-forwarded-host": host } });

afterEach(() => vi.unstubAllEnvs());

it("never builds a reset link to another site in production", () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("APP_ORIGIN", "https://school.zaqsa.com");
  for (const h of [
    "evil.com",
    "greenvalley.school.zaqsa.com:443@evil.com",
    "x.school.zaqsa.com:1/@evil.com",
  ])
    expect(originOf(req(h))).toBe("https://school.zaqsa.com");
  expect(originOf(req("greenvalley.school.zaqsa.com, evil.com"))).toBe(
    "https://greenvalley.school.zaqsa.com",
  );
});

it("treats a development server that really sends mail as live", () => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("BREVO_API_KEY", "x");
  vi.stubEnv("APP_ORIGIN", "https://school.zaqsa.com");
  expect(originOf(req("evil.com"))).toBe("https://school.zaqsa.com");
});

it("keeps the request's own address on a local server with no mail provider", () => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("BREVO_API_KEY", "");
  vi.stubEnv("MAIL_PROVIDER", "");
  expect(originOf(req("localhost:3000"))).toBe("https://localhost:3000");
});
