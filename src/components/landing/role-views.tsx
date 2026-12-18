"use client";

import Link from "next/link";
import { useState } from "react";
import { ROUTES } from "@/lib/site";

/**
 * "A home for everyone in the school": one tab per role, each showing the real home screen of the
 * demo school (captured from the running app with the demo data), on a desktop or a phone frame.
 */
type RoleView = {
  id: string;
  tab: string;
  who: string;
  body: string;
  points: string[];
  image: string;
  device: "desktop" | "phone";
  path: string;
};

const VIEWS: RoleView[] = [
  {
    id: "owner",
    tab: "Owner",
    who: "Owners and management",
    body: "Your whole school today: who is here, what is paid and what needs you.",
    points: [
      "Students, staff and fees collected on one screen",
      "Approvals, reports and payroll one tap away",
      "Setup checklist for the school, step by step",
    ],
    image: "/landing/roles/owner.jpg",
    device: "desktop",
    path: "school.zaqsa.com/school",
  },
  {
    id: "principal",
    tab: "Principal",
    who: "Principals and vice principals",
    body: "Approvals, attendance, staff and notices for the day, in one place.",
    points: [
      "Approval inbox with the request and who raised it",
      "Attendance today, by wing",
      "Compose a notice for a class or the whole school",
    ],
    image: "/landing/roles/principal.jpg",
    device: "desktop",
    path: "school.zaqsa.com/school",
  },
  {
    id: "teacher",
    tab: "Teacher",
    who: "Teachers",
    body: "Their own classes and timetable, with attendance, marks and homework in a tap.",
    points: [
      "Today's classes and the full timetable",
      "Mark attendance, add homework, enter marks",
      "Small tasks waiting for them, in one list",
    ],
    image: "/landing/roles/teacher.jpg",
    device: "desktop",
    path: "school.zaqsa.com/teacher",
  },
  {
    id: "accountant",
    tab: "Accounts",
    who: "Accountants and office staff",
    body: "Fees, receipts and payroll, with dues and refunds in a clear trail.",
    points: [
      "Fees outstanding and collected this month",
      "Fee collection, student ledger and refunds",
      "Refund requests waiting for a decision",
    ],
    image: "/landing/roles/accountant.jpg",
    device: "desktop",
    path: "school.zaqsa.com/school",
  },
  {
    id: "parent",
    tab: "Parent",
    who: "Parents",
    body: "Their own child's day on a phone: fees, homework, results and school notices.",
    points: [
      "Switch between children if there is more than one",
      "Fees outstanding and school notices",
      "Attendance, homework, results and fees in the menu",
    ],
    image: "/landing/roles/parent.jpg",
    device: "phone",
    path: "school.zaqsa.com/parent",
  },
  {
    id: "student",
    tab: "Student",
    who: "Students",
    body: "Timetable, homework, exams and results, and nothing meant for staff.",
    points: [
      "Today's timetable and homework",
      "Exams and results",
      "School notices, like the annual sports day",
    ],
    image: "/landing/roles/student.jpg",
    device: "phone",
    path: "school.zaqsa.com/student",
  },
];

function Desktop({ view }: { view: RoleView }) {
  return (
    <div className="border-line overflow-hidden rounded-2xl border bg-white shadow-[0_30px_70px_-30px_rgb(27_29_24/0.45)]">
      <div className="border-line bg-paper-2 flex items-center gap-3 border-b px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden="true">
          <i className="size-2.5 rounded-full bg-[#e9877e]" />
          <i className="size-2.5 rounded-full bg-[#e8c36a]" />
          <i className="size-2.5 rounded-full bg-[#7fc48b]" />
        </span>
        <span className="text-muted min-w-0 flex-1 truncate rounded-full bg-white px-3 py-1 text-center text-[0.72rem]">
          {view.path}
        </span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={view.image}
        alt={`${view.who}: the home screen of the demo school`}
        width={1280}
        height={800}
        loading="lazy"
        className="block h-auto w-full"
      />
    </div>
  );
}

function Phone({ view }: { view: RoleView }) {
  return (
    <div className="mx-auto w-[min(290px,78vw)] rounded-[2.6rem] bg-[#23271f] p-2.5 shadow-[0_30px_70px_-26px_rgb(27_29_24/0.6)]">
      <div className="relative overflow-hidden rounded-[2.1rem] bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={view.image}
          alt={`${view.who}: the home screen of the demo school on a phone`}
          width={780}
          height={1600}
          loading="lazy"
          className="block h-auto w-full"
        />
      </div>
    </div>
  );
}

export function RoleViews() {
  const [id, setId] = useState("owner");
  const view = VIEWS.find((v) => v.id === id) ?? (VIEWS[0] as RoleView);
  return (
    <div>
      <div
        role="tablist"
        aria-label="Choose a role"
        className="mx-auto mb-8 flex max-w-full flex-wrap justify-center gap-2"
      >
        {VIEWS.map((v) => (
          <button
            key={v.id}
            role="tab"
            id={`role-tab-${v.id}`}
            aria-selected={v.id === id}
            aria-controls="role-panel"
            onClick={() => setId(v.id)}
            className={
              v.id === id
                ? "bg-accent rounded-full px-5 py-2.5 text-sm font-bold text-white"
                : "border-line text-ink hover:border-accent rounded-full border bg-white px-5 py-2.5 text-sm font-semibold transition-colors"
            }
          >
            {v.tab}
          </button>
        ))}
      </div>
      <div
        id="role-panel"
        role="tabpanel"
        aria-labelledby={`role-tab-${view.id}`}
        className={
          view.device === "desktop"
            ? "grid items-center gap-8 lg:grid-cols-[0.8fr_1.4fr] lg:gap-12"
            : "grid items-center gap-8 lg:grid-cols-[1fr_0.7fr] lg:gap-16"
        }
      >
        <div className={view.device === "phone" ? "lg:order-1" : ""}>
          <p className="text-accent-ink text-sm font-bold tracking-wide uppercase">{view.who}</p>
          <h3 className="text-ink mt-2 font-sans text-[clamp(1.4rem,2.4vw,1.9rem)] leading-tight font-bold">
            {view.body}
          </h3>
          <ul className="text-ink mt-5 grid gap-2.5">
            {view.points.map((p) => (
              <li key={p} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="bg-accent mt-[0.45rem] size-2 flex-none rounded-full"
                />
                {p}
              </li>
            ))}
          </ul>
          <p className="text-muted mt-5 text-[0.82rem]">
            Screen from the demo school, with sample data. Each person sees only what is theirs.
          </p>
          <Link
            href={ROUTES.signIn}
            className="bg-accent hover:bg-accent-ink mt-6 inline-flex rounded-xl px-6 py-3 font-bold text-white transition-colors"
          >
            Sign in
          </Link>
        </div>
        <div>{view.device === "desktop" ? <Desktop view={view} /> : <Phone view={view} />}</div>
      </div>
    </div>
  );
}
