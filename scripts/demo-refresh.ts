/**
 * Brings the demonstration school up to date: fills every screen with sample data and makes one
 * login for every role. Only the demo school is touched (DEMO_SCHOOL_SLUGS, default "demoschool").
 *
 *   $env:DEMO_PASSWORD = "<a strong password you choose>"
 *   npx tsx scripts/demo-refresh.ts
 *
 * The password is read from the environment and is not stored anywhere in the code. It can be run
 * again: what exists is skipped. Run it with DATABASE_URL set to the database you mean.
 */
import { loadDemoMeetings, loadDemoExtras } from "../src/server/demo-extras";
import { createDemoLogins, isDemoSlug } from "../src/server/demo-data";
import { prisma } from "../src/server/db";

async function main() {
  const password = process.env.DEMO_PASSWORD ?? "";
  if (password.length < 10) throw new Error("Set DEMO_PASSWORD (at least 10 characters).");
  const slug = (process.env.DEMO_SCHOOL_SLUGS ?? "demoschool").split(",")[0]!.trim();
  if (!isDemoSlug(slug)) throw new Error(`${slug} is not a demo school.`);
  const tenant = await prisma.tenant.findUniqueOrThrow({ where: { slug } });
  const host = (process.env.DATABASE_URL ?? "").replace(/^.*@/, "").split("/")[0];
  console.log(`School: ${tenant.name}   Database host: ${host || "local file"}`);
  const logins = await createDemoLogins(tenant.id, password);
  const owner =
    (await prisma.membership.findFirst({
      where: { tenantId: tenant.id, role: { in: ["principal", "school_owner"] } },
      include: { user: true },
    })) ?? null;
  if (!owner) throw new Error("The school has no principal or owner yet.");
  const extras = await loadDemoExtras(tenant.id, owner.userId, owner.user.name);
  const meetings = await loadDemoMeetings(tenant.id);
  console.log("Logins made:", logins.made.length ? logins.made : "none new");
  console.log("Added:", extras.added.length ? extras.added : "nothing new");
  console.log("Meeting requests added:", meetings);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
