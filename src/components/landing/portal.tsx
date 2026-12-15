import Link from "next/link";
import { BookOpenCheck } from "lucide-react";
import { DemoForm } from "@/components/landing/demo-form";
import { Icon } from "@/components/ui/icon";
import { CAPABILITIES, featureId, ROLES } from "@/lib/data/content";
import { infoHref, ROUTES } from "@/lib/site";
import { HowStarts } from "./fold-home";
import { HomeTemplate } from "./home-template";
import { ViewsPanel } from "./portal-client";

const wrap = "mx-auto w-full max-w-[1200px] px-6";
const btn =
  "bg-ink hover:bg-ink-2 inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 font-semibold text-white transition-colors";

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

function Modules() {
  return (
    <section id="features" aria-labelledby="features-title" className="bg-paper-2 py-16">
      <div className={wrap}>
        <Heading
          id="features-title"
          title="Our modules"
          sub="Switch on what your school needs today and add more as you grow."
        />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((c) => (
            <li
              key={c.title}
              id={featureId(c.title)}
              className="bg-surface flex gap-4 rounded-2xl p-5 shadow-[0_2px_12px_rgb(58_29_18/0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgb(58_29_18/0.1)]"
            >
              <span className="bg-paper text-accent-ink grid size-11 flex-none place-items-center rounded-xl">
                <Icon name={c.icon} className="size-5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-ink font-sans text-[1rem] font-bold tracking-normal">
                  {c.title}
                </h3>
                <p className="text-muted mt-1 text-[0.86rem]">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-9 text-center">
          <Link href={ROUTES.demo} className={btn}>
            See every module in a demo
          </Link>
        </div>
      </div>
    </section>
  );
}

function Roles() {
  return (
    <section id="roles" aria-labelledby="roles-title" className="py-16">
      <div className={wrap}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="roles-title"
              className="text-ink font-sans text-[clamp(1.7rem,3vw,2.3rem)] font-bold tracking-tight"
            >
              A home for everyone in the school
            </h2>
            <p className="text-muted mt-1">
              Each person signs in to their own home and sees only what is theirs.
            </p>
          </div>
          <Link href={ROUTES.signIn} className={btn}>
            Sign in
          </Link>
        </div>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ROLES.map((r) => (
            <li
              key={r.id}
              id={`role-${r.id}`}
              className="border-line bg-surface flex flex-col rounded-2xl border p-5 transition hover:shadow-[0_10px_24px_rgb(58_29_18/0.08)]"
            >
              <div className="flex items-center gap-3">
                <span className="bg-paper-2 text-ink grid size-11 place-items-center rounded-full">
                  <BookOpenCheck className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-ink font-sans text-[1rem] font-bold tracking-normal">
                    {r.label}
                  </h3>
                  <p className="text-accent-ink text-[0.8rem] font-semibold">{r.title}</p>
                </div>
              </div>
              <p className="text-muted mt-3 text-[0.9rem]">{r.body}</p>
              <dl className="bg-surface-muted mt-4 grid gap-1.5 rounded-xl p-3 text-[0.82rem]">
                {r.rows.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-ink font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-muted/70 mt-2 text-[0.72rem]">Sample figures</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Showcase() {
  return (
    <section id="showcase" aria-labelledby="show-title" className="bg-surface-muted py-16">
      <div className={wrap}>
        <Heading
          id="show-title"
          title="One workspace, four views of the school."
          sub="Illustrative screens with sample data. Pick a view to see it."
        />
        <ViewsPanel />
      </div>
    </section>
  );
}

const CONTACTS = [
  { label: "Book a demo", value: "Fill the form below", href: "#demo-name" },
  { label: "Help centre", value: "Answers for staff and parents", href: infoHref("help") },
  { label: "Guides", value: "Step-by-step how-tos", href: infoHref("guides") },
  { label: "Contact", value: "Talk to the ZAQSA team", href: infoHref("contact") },
];

function Demo() {
  return (
    <section id="demo" aria-labelledby="cta-title" className="bg-ink text-white">
      <div className="border-b border-white/10">
        <ul className={`${wrap} grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4`}>
          {CONTACTS.map((c) => (
            <li key={c.label}>
              <p className="text-on-dark text-[0.8rem]">{c.label}</p>
              <Link href={c.href} className="hover:text-accent-light font-semibold">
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
          <p className="text-accent-light text-sm font-bold tracking-wide uppercase">Get started</p>
          <h2
            id="cta-title"
            className="mt-2 font-sans text-[clamp(1.9rem,4vw,2.8rem)] leading-tight font-bold tracking-tight text-white"
          >
            Your school, its own workspace, one connected platform.
          </h2>
          <p className="text-on-dark mt-4 max-w-[52ch]">
            Tell us about your school and the ZAQSA team will set up a walkthrough with your own
            classes, fee plans and buses.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#demo-name"
              className="bg-accent-light text-ink rounded-xl px-6 py-3 font-bold transition-colors hover:bg-[#b6e24f]"
            >
              Book a Demo
            </a>
            <Link
              href={ROUTES.signIn}
              className="hover:bg-surface hover:text-ink rounded-xl border border-white/40 px-6 py-3 font-semibold transition-colors"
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
          <Modules />
          <Roles />
          <Showcase />
          <HowStarts />
          <Demo />
        </div>
      }
    />
  );
}
