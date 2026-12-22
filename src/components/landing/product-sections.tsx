"use client";

import { Building2, ClipboardCheck, IndianRupee, MessageSquare } from "@/components/ui/icons";
import { useState } from "react";

/**
 * Sections of the home page built from real screens of the demo school (captured from the running
 * app with the demo data), so that visitors see how ZAQSA School really works.
 */
const wrap = "mx-auto w-full max-w-[1200px] px-6";
const IMG = "/landing/product/";

function Heading({ id, title, sub }: { id: string; title: string; sub?: string }) {
  return (
    <div className="mb-10 text-center">
      <h2
        id={id}
        className="text-ink font-sans text-[clamp(1.7rem,3vw,2.3rem)] font-bold tracking-tight"
      >
        {title}
      </h2>
      {sub ? <p className="text-muted mx-auto mt-2 max-w-[62ch]">{sub}</p> : null}
    </div>
  );
}

/** A browser window around a screen. */
function Frame({ file, alt, url }: { file: string; alt: string; url: string }) {
  return (
    <div className="border-line overflow-hidden rounded-2xl border bg-white shadow-[0_30px_70px_-30px_rgb(27_29_24/0.45)]">
      <div className="border-line bg-paper-2 flex items-center gap-3 border-b px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden="true">
          <i className="size-2.5 rounded-full bg-[#e9877e]" />
          <i className="size-2.5 rounded-full bg-[#e8c36a]" />
          <i className="size-2.5 rounded-full bg-[#7fc48b]" />
        </span>
        <span className="text-muted min-w-0 flex-1 truncate rounded-full bg-white px-3 py-1 text-center text-[0.72rem]">
          {url}
        </span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${IMG}${file}.jpg`}
        alt={alt}
        width={1280}
        height={800}
        loading="lazy"
        className="block h-auto w-full"
      />
    </div>
  );
}

/* ---------------- the all-in-one platform: six real screens in cards ---------------- */

const TINTS = [
  "bg-[#e0e9d1]",
  "bg-[#f8e2d1]",
  "bg-[#dce6f9]",
  "bg-[#f3ead0]",
  "bg-[#e5def2]",
  "bg-[#d9ebe6]",
];

const PLATFORM = [
  {
    file: "admissions",
    title: "Admissions",
    text: "Every enquiry with its stage and a form number, from the website or the front desk.",
  },
  {
    file: "students",
    title: "Students",
    text: "One directory with class, guardian, fees and attendance beside each name.",
  },
  {
    file: "fees",
    title: "Fees and receipts",
    text: "Invoices, what is paid, what is overdue, and one receipt for each payment.",
  },
  {
    file: "payroll",
    title: "Staff payroll",
    text: "Salaries worked out from attendance, with a payslip for every staff member.",
  },
  {
    file: "library",
    title: "Library",
    text: "The catalogue with copies and what is available, plus issue and return.",
  },
  {
    file: "transport",
    title: "School bus",
    text: "Vehicles, drivers and routes, and bus requests from families.",
  },
];

export function PlatformCards() {
  return (
    <section id="platform" aria-labelledby="platform-title" className="scroll-mt-24 py-16">
      <div className={wrap}>
        <Heading
          id="platform-title"
          title="The all-in-one platform for running a school."
          sub="Real screens from our demo school, with demo data. Every school gets its own private workspace."
        />
        <div className="border-line bg-surface rounded-[2rem] border p-4 shadow-[0_24px_60px_-28px_rgb(27_29_24/0.22)] sm:p-6">
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {PLATFORM.map((c, i) => (
              <li
                key={c.file}
                className={`${TINTS[i % TINTS.length]} border-line/70 flex flex-col overflow-hidden rounded-2xl border p-5 transition hover:-translate-y-1 hover:shadow-[0_22px_44px_-24px_rgb(27_29_24/0.4)]`}
              >
                <div>
                  <h3 className="text-ink font-sans text-[1.15rem] font-bold">{c.title}</h3>
                  <p className="text-ink/70 mt-1.5 min-h-[3.4em] text-[0.9rem]">{c.text}</p>
                </div>
                <div className="border-line mt-4 overflow-hidden rounded-xl border bg-white shadow-[0_12px_28px_-14px_rgb(27_29_24/0.35)]">
                  <div className="border-line bg-paper-2 flex items-center gap-1.5 border-b px-3 py-2" aria-hidden="true">
                    <i className="size-2 rounded-full bg-[#e9877e]" />
                    <i className="size-2 rounded-full bg-[#e8c36a]" />
                    <i className="size-2 rounded-full bg-[#7fc48b]" />
                  </div>
                  <div className="h-[196px] overflow-hidden">
                    {/* the picture is shifted left so the menu on its side is out of view */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`${IMG}${c.file}.jpg`}
                      alt={`${c.title} screen of the demo school`}
                      width={1280}
                      height={800}
                      loading="lazy"
                      style={{ width: "121.9%", maxWidth: "none", marginLeft: "-21.9%" }}
                      className="block h-auto"
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------------- admission walk-through ---------------- */

const STEPS = [
  {
    file: "admissions",
    title: "An enquiry arrives",
    text: "From the school website or the front desk. Each file gets a form number that carries on from the last one the school used, and it can be changed by hand.",
  },
  {
    file: "admission-new",
    title: "Fill the form once",
    text: "Student, parents, previous school and fee category. Attach the photo, birth certificate and, for a transfer student, the TC.",
  },
  {
    file: "admission-preview",
    title: "Preview, stamp and sign",
    text: "The form shows the school's letterhead, stamp and signature. Download it as a PDF for the parent to sign.",
  },
  {
    file: "students",
    title: "Admit, and the student is on the list",
    text: "Admitting creates the student record in the class, and the photo and documents move with the student.",
  },
];

export function AdmissionSteps() {
  const [i, setI] = useState(0);
  const step = STEPS[i] ?? STEPS[0]!;
  return (
    <section id="admission" aria-labelledby="adm-title" className="bg-paper-2 scroll-mt-24 py-16">
      <div className={wrap}>
        <Heading
          id="adm-title"
          title="Admit a student, from enquiry to class list."
          sub="Four steps, shown on the demo school's own screens."
        />
        <div className="grid items-center gap-8 lg:grid-cols-[0.8fr_1.4fr] lg:gap-12">
          <ol className="grid gap-3" aria-label="Admission steps">
            {STEPS.map((s, n) => (
              <li key={s.title}>
                <button
                  type="button"
                  onClick={() => setI(n)}
                  aria-current={n === i ? "step" : undefined}
                  className={
                    n === i
                      ? "border-accent flex w-full gap-4 rounded-2xl border-2 bg-white p-4 text-left shadow-[0_12px_30px_-18px_rgb(27_29_24/0.4)]"
                      : "border-line hover:border-accent flex w-full gap-4 rounded-2xl border bg-white/60 p-4 text-left transition-colors"
                  }
                >
                  <span
                    className={
                      n === i
                        ? "bg-accent grid size-9 flex-none place-items-center rounded-full text-sm font-bold text-white"
                        : "bg-paper-2 text-ink grid size-9 flex-none place-items-center rounded-full text-sm font-bold"
                    }
                  >
                    {n + 1}
                  </span>
                  <span>
                    <span className="text-ink block font-bold">{s.title}</span>
                    {n === i ? (
                      <span className="text-muted mt-1 block text-[0.9rem]">{s.text}</span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <Frame
            file={step.file}
            alt={`${step.title}: a screen of the demo school`}
            url="school.zaqsa.com/school/admissions"
          />
        </div>
      </div>
    </section>
  );
}

/* ---------------- one workspace, four views ---------------- */

const VIEWS = [
  {
    id: "institution",
    label: "Institution",
    caption: "People and structure",
    Icon: Building2,
    file: "staff",
    url: "school.zaqsa.com/school/staff",
    title: "Everyone who works at the school, in one place.",
    text: "Add staff once with a role and department, and decide who can open what.",
  },
  {
    id: "academics",
    label: "Academics",
    caption: "Classes and attendance",
    Icon: ClipboardCheck,
    file: "attendance",
    url: "school.zaqsa.com/school/attendance",
    title: "Attendance for the whole school, by class.",
    text: "See which classes have marked today, who is present and who is absent, and pick a date.",
  },
  {
    id: "finance",
    label: "Finance",
    caption: "Fees and receipts",
    Icon: IndianRupee,
    file: "fees",
    url: "school.zaqsa.com/school/fees",
    title: "Fees collected and fees outstanding, at a glance.",
    text: "Invoices with paid and due amounts. Open an unpaid invoice to record a payment.",
  },
  {
    id: "communication",
    label: "Communication",
    caption: "Notices to families",
    Icon: MessageSquare,
    file: "notices",
    url: "school.zaqsa.com/school/notices",
    title: "Notices for a class, a section or the whole school.",
    text: "Compose once, publish, and keep the history of what was sent and who sent it.",
  },
];

export function FourViews() {
  const [id, setId] = useState("institution");
  const v = VIEWS.find((x) => x.id === id) ?? VIEWS[0]!;
  return (
    <section id="showcase" aria-labelledby="show-title" className="scroll-mt-24 py-16">
      <div className={wrap}>
        <Heading
          id="show-title"
          title="One workspace, four views of the school."
          sub="Pick a view to see how it works. These are real screens with demo data."
        />
        <div
          role="tablist"
          aria-label="Choose a view"
          className="mx-auto mb-6 grid max-w-[900px] grid-cols-2 gap-2 md:grid-cols-4"
        >
          {VIEWS.map((x) => (
            <button
              key={x.id}
              role="tab"
              aria-selected={x.id === id}
              aria-controls="view-panel"
              id={`view-tab-${x.id}`}
              onClick={() => setId(x.id)}
              className={
                x.id === id
                  ? "border-accent flex items-center gap-3 rounded-2xl border-2 bg-white p-3 text-left shadow-[0_12px_30px_-18px_rgb(27_29_24/0.4)]"
                  : "border-line hover:border-accent flex items-center gap-3 rounded-2xl border bg-white/60 p-3 text-left transition-colors"
              }
            >
              <span
                className={
                  x.id === id
                    ? "bg-accent grid size-10 flex-none place-items-center rounded-xl text-white"
                    : "bg-paper-2 text-accent-ink grid size-10 flex-none place-items-center rounded-xl"
                }
              >
                <x.Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="text-ink block text-sm font-bold">{x.label}</span>
                <span className="text-muted block truncate text-xs">{x.caption}</span>
              </span>
            </button>
          ))}
        </div>
        <div id="view-panel" role="tabpanel" aria-labelledby={`view-tab-${v.id}`}>
          <Frame file={v.file} alt={`${v.label}: a screen of the demo school`} url={v.url} />
          <div className="mx-auto mt-6 max-w-[62ch] text-center">
            <h3 className="text-ink font-sans text-[1.3rem] font-bold">{v.title}</h3>
            <p className="text-muted mt-1.5">{v.text}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
