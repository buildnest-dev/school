import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarCheck,
  CheckCircle2,
  GraduationCap,
  LayoutGrid,
  LogIn,
  Phone,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { DemoForm } from "@/components/landing/demo-form";
import { HeroDashboard } from "@/components/landing/hero-dashboard";
import { Icon } from "@/components/ui/icon";
import { CAPABILITIES, featureId, ROLES } from "@/lib/data/content";
import { infoHref, ROUTES } from "@/lib/site";
import { FinderBar, ViewsPanel } from "./portal-client";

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

const QUICK_ACTIONS: { label: string; href: string; icon: ReactNode }[] = [
  { label: "Book a Demo", href: ROUTES.demo, icon: <CalendarCheck className="size-[18px]" /> },
  { label: "Sign in to your school", href: ROUTES.signIn, icon: <LogIn className="size-[18px]" /> },
  { label: "Explore modules", href: "/#features", icon: <LayoutGrid className="size-[18px]" /> },
  { label: "Who it's for", href: "/#roles", icon: <Users className="size-[18px]" /> },
  { label: "Contact us", href: infoHref("contact"), icon: <Phone className="size-[18px]" /> },
];

function Hero() {
  return (
    <section aria-labelledby="hero-title" className="pt-8 pb-14">
      <div className={wrap}>
        <div className="hidden md:block">
          <FinderBar />
        </div>
        <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
          <div className="relative flex min-h-[460px] flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-[#f3e6cf] via-[#fbf3e4] to-[#e8f3d2] shadow-[0_10px_40px_rgb(58_29_18/0.08)]">
            <span className="text-ink bg-surface m-6 mb-0 w-fit rounded-full px-4 py-1.5 text-[0.8rem] font-bold shadow-sm">
              School management platform
            </span>
            <div className="relative h-[300px] overflow-hidden px-6 pt-5 lg:h-auto lg:min-h-[260px] lg:flex-1">
              <div className="pointer-events-auto origin-top-left">
                <HeroDashboard />
              </div>
            </div>
            <div className="from-ink via-ink/95 absolute inset-x-0 bottom-0 bg-gradient-to-t to-transparent px-7 pt-20 pb-7">
              <h1
                id="hero-title"
                className="font-sans text-[clamp(1.9rem,4vw,2.9rem)] leading-tight font-bold tracking-tight text-white"
              >
                One platform. <span className="text-accent-light">Every school.</span>
              </h1>
              <p className="text-on-dark mt-2 max-w-[52ch] text-[0.98rem]">
                Attendance, fees, exams, homework, library and bus tracking in one place, with a
                separate workspace for every school.
              </p>
            </div>
          </div>

          <aside
            aria-label="Quick actions"
            className="bg-paper-2 grid content-center gap-3 rounded-3xl p-5"
          >
            {QUICK_ACTIONS.map((a) => (
              <Link
                key={a.label}
                href={a.href}
                className="group text-ink bg-surface flex items-center gap-3.5 rounded-full px-4 py-3 font-semibold shadow-[0_2px_10px_rgb(58_29_18/0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgb(58_29_18/0.12)]"
              >
                <span className="bg-paper text-accent-ink grid size-9 place-items-center rounded-full">
                  {a.icon}
                </span>
                {a.label}
                <ArrowRight
                  className="text-muted/70 ml-auto size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </aside>
        </div>
      </div>
    </section>
  );
}

const CHIPS = [
  "Daily attendance",
  "Family fee ledger",
  "Exams & report cards",
  "Homework desk",
  "Library issue desk",
  "Live bus tracking",
  "Certificates",
  "Timetables",
];

function About() {
  const stats = [
    { value: String(CAPABILITIES.length), label: "Core modules", tone: "bg-paper-2" },
    {
      value: String(ROLES.length),
      label: "Role-based homes",
      tone: "bg-surface border border-line",
    },
    { value: "1", label: "Own workspace per school", tone: "bg-surface border border-line" },
    { value: "Any", label: "Phone, tablet or laptop", tone: "bg-paper-2" },
  ];
  return (
    <section id="about" aria-labelledby="about-title" className="py-16">
      <div className={wrap}>
        <div className="mx-auto max-w-[760px] text-center">
          <h2
            id="about-title"
            className="text-ink font-sans text-[clamp(1.7rem,3vw,2.3rem)] font-bold tracking-tight"
          >
            Everything a school runs on, in one workspace.
          </h2>
          <p className="text-muted mt-4">
            ZAQSA School brings the office, the classroom and the family onto one platform.
            Principals see the whole school, teachers take attendance and enter marks, accounts
            collect fees family-wise, and parents follow their children — including the school bus —
            from their phone.
          </p>
          <ul className="mt-6 flex flex-wrap justify-center gap-2">
            {CHIPS.map((c) => (
              <li
                key={c}
                className="text-ink border-line bg-surface inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.82rem]"
              >
                <CheckCircle2 className="text-accent size-3.5" aria-hidden="true" />
                {c}
              </li>
            ))}
          </ul>
          <Link href={ROUTES.demo} className={`${btn} mt-7`}>
            Book a Demo
          </Link>
        </div>

        <div className="mt-12 grid items-center gap-5 md:grid-cols-[1fr_1.6fr_1fr]">
          <div className="grid gap-5">
            {stats.slice(0, 2).map((s) => (
              <Stat key={s.label} {...s} />
            ))}
          </div>
          <div className="bg-paper-2 mx-auto grid aspect-[4/3] w-full max-w-[460px] place-items-center rounded-t-full px-10 pt-16 pb-8 text-center">
            <div className="grid justify-items-center gap-3">
              <span className="bg-ink grid size-16 place-items-center rounded-2xl text-white shadow-lg">
                <GraduationCap className="size-8" aria-hidden="true" />
              </span>
              <p className="text-ink text-lg font-bold">Built for Indian schools</p>
              <p className="text-muted max-w-[32ch] text-[0.9rem]">
                Classes and sections, family-wise fees in ₹, mid-term and final results, and
                printable report cards.
              </p>
            </div>
          </div>
          <div className="grid gap-5">
            {stats.slice(2).map((s) => (
              <Stat key={s.label} {...s} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label, tone }: { value: string; label: string; tone: string }) {
  return (
    <div className={`${tone} rounded-2xl px-6 py-5`}>
      <p className="text-ink text-3xl font-bold">{value}</p>
      <p className="text-muted mt-1 text-[0.85rem]">{label}</p>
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
    <div className="bg-paper">
      <Hero />
      <About />
      <Modules />
      <Roles />
      <Showcase />
      <Demo />
    </div>
  );
}
