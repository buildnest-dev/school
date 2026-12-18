import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DemoForm } from "@/components/landing/demo-form";
import { Icon } from "@/components/ui/icon";
import { CAPABILITIES, featureId } from "@/lib/data/content";
import { infoHref, ROUTES } from "@/lib/site";
import { HowStarts } from "./fold-home";
import { HomeTemplate } from "./home-template";
import { AdmissionSteps, FourViews, PlatformCards } from "./product-sections";
import { RoleViews } from "./role-views";

const wrap = "mx-auto w-full max-w-[1200px] px-6";

function Heading({ id, title, sub }: { id: string; title: string; sub?: string }) {
  return (
    <div className="mb-10 text-center">
      <h2
        id={id}
        className="text-ink font-sans text-[clamp(1.7rem,3vw,2.3rem)] font-bold tracking-tight"
      >
        {title}
      </h2>
      {sub ? <p className="text-muted mx-auto mt-2 max-w-[60ch]">{sub}</p> : null}
    </div>
  );
}

const TINTS = [
  "bg-[#e0e9d1]",
  "bg-[#f8e2d1]",
  "bg-[#dce6f9]",
  "bg-[#f3ead0]",
  "bg-[#e5def2]",
  "bg-[#d9ebe6]",
];

function Modules() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="bg-paper-2 scroll-mt-24 py-16"
    >
      <div className={wrap}>
        <Heading
          id="features-title"
          title="Our modules"
          sub="Switch on what your school needs today and add more as you grow."
        />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((c, i) => (
            <li
              key={c.title}
              id={featureId(c.title)}
              className={`${TINTS[i % TINTS.length]} group flex flex-col rounded-3xl p-6 transition hover:-translate-y-1 hover:shadow-[0_22px_44px_-24px_rgb(27_29_24/0.4)]`}
            >
              <div className="flex items-start justify-between">
                <span className="text-accent-ink grid size-12 place-items-center rounded-2xl bg-white shadow-sm">
                  <Icon name={c.icon} className="size-5" />
                </span>
                <span className="text-ink/25 font-sans text-2xl font-bold tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="text-ink mt-6 font-sans text-[1.05rem] font-bold tracking-normal">
                {c.title}
              </h3>
              <p className="text-ink/70 mt-2 text-[0.88rem]">{c.body}</p>
              <Link
                href="#demo"
                className="text-accent-ink mt-5 inline-flex items-center gap-1.5 text-sm font-bold group-hover:gap-2.5"
              >
                See it in the demo <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Roles() {
  return (
    <section id="roles" aria-labelledby="roles-title" className="py-16">
      <div className={wrap}>
        <Heading
          id="roles-title"
          title="A home for everyone in the school"
          sub="Each person signs in to their own home and sees only what is theirs. These are real screens from our demo school."
        />
        <RoleViews />
      </div>
    </section>
  );
}

const CONTACTS = [
  { label: "Book a demo", value: "Fill the form below", href: "#demo-name" },
  { label: "Help centre", value: "Answers for staff and parents", href: infoHref("help") },
  { label: "Contact", value: "Talk to the ZAQSA team", href: infoHref("contact") },
];

function Demo() {
  return (
    <section id="demo" aria-labelledby="cta-title" className="bg-paper-2 text-ink">
      <div className="border-line border-b">
        <ul className={`${wrap} grid gap-6 py-8 sm:grid-cols-3`}>
          {CONTACTS.map((c) => (
            <li key={c.label}>
              <p className="text-muted text-[0.8rem]">{c.label}</p>
              <Link href={c.href} className="hover:text-accent font-semibold">
                {c.value}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div
        className={`${wrap} grid items-center gap-10 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20`}
      >
        <div>
          <p className="text-accent-ink text-sm font-bold tracking-wide uppercase">Get started</p>
          <h2
            id="cta-title"
            className="text-ink mt-2 font-sans text-[clamp(1.9rem,4vw,2.8rem)] leading-tight font-bold tracking-tight"
          >
            Your school, its own workspace, one connected platform.
          </h2>
          <p className="text-muted mt-4 max-w-[52ch]">
            Tell us about your school and the ZAQSA team will set up a walkthrough with your own
            classes, fee plans and buses.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#demo-name"
              className="bg-accent hover:bg-accent-ink rounded-xl px-6 py-3 font-bold text-white transition-colors"
            >
              Book a Demo
            </a>
            <Link
              href={ROUTES.signIn}
              className="border-accent text-accent-ink hover:bg-accent rounded-xl border-2 px-6 py-3 font-bold transition-colors hover:text-white"
            >
              Sign in
            </Link>
          </div>
        </div>
        <DemoForm />
      </div>
    </section>
  );
}

export function SchoolPortalHome() {
  return (
    <HomeTemplate
      after={
        <div className="bg-paper">
          <PlatformCards />
          <AdmissionSteps />
          <Modules />
          <Roles />
          <FourViews />
          <HowStarts />
          <Demo />
        </div>
      }
    />
  );
}
