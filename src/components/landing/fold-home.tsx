"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ROUTES } from "@/lib/site";
import { FinderBar } from "./portal-client";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const wrap = "mx-auto w-full max-w-[1200px] px-6";
const MOTION = "(prefers-reduced-motion: no-preference)";

/** Each word sits in its own mask so it can rise on its own. */
function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-top">
          <span data-w className="inline-block">
            {w}
          </span>
          {" "}
        </span>
      ))}
    </>
  );
}

function Ring({ value, max }: { value: number; max: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 64 64" className="size-16 -rotate-90" aria-hidden="true">
      <circle cx="32" cy="32" r={r} fill="none" stroke="#dedbd0" strokeWidth="7" />
      <circle
        cx="32"
        cy="32"
        r={r}
        fill="none"
        stroke="#2f5b3c"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value / max)}
      />
    </svg>
  );
}

/** A full-bleed card that folds into a rounded one as you scroll, with a headline that rises word by word. */
export function FoldHero() {
  const root = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION, () => {
      const ctx = gsap.context(() => {
        gsap.from("[data-w]", { yPercent: 115, duration: 0.9, stagger: 0.06, ease: "power3.out" });
        gsap.from("[data-rise]", {
          y: 24,
          opacity: 0,
          duration: 0.8,
          stagger: 0.1,
          delay: 0.5,
          ease: "power2.out",
        });
        gsap.to("[data-float]", {
          y: -10,
          duration: 2.4,
          yoyo: true,
          repeat: -1,
          ease: "sine.inOut",
          stagger: 0.4,
        });
        gsap.fromTo(
          card.current,
          { borderRadius: 0, scale: 1 },
          {
            borderRadius: 36,
            scale: 0.95,
            ease: "none",
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }, root);
      return () => ctx.revert();
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} aria-labelledby="hero-title" className="bg-paper pb-10">
      <div className={`${wrap} hidden pt-5 md:block`}>
        <FinderBar />
      </div>
      <div
        ref={card}
        className="relative mt-5 overflow-hidden bg-gradient-to-br from-[#ebe8df] via-[#f3f1eb] to-[#e0e9d1] px-6 py-16 md:py-24"
      >
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p
              data-rise
              className="bg-surface text-ink inline-block rounded-full px-4 py-1.5 text-[0.8rem] font-bold shadow-sm"
            >
              School management for India
            </p>
            <h1
              id="hero-title"
              className="font-display text-ink mt-5 text-[clamp(2.4rem,6vw,4.6rem)] leading-[1.02] tracking-tight"
            >
              <Words text="Every class, fee and family, calmly in one place." />
            </h1>
            <p data-rise className="text-muted mt-5 max-w-[50ch] text-[1.05rem]">
              Attendance, fees, homework, results and the bus, with a private workspace for each
              school. Principals see the day at a glance. Teachers finish in a tap. Parents stop
              calling the office.
            </p>
            <div data-rise className="mt-7 flex flex-wrap gap-3">
              <a
                href="#demo-name"
                className="bg-accent hover:bg-accent-ink rounded-full px-7 py-3.5 font-semibold text-white transition-colors"
              >
                Book a demo
              </a>
              <Link
                href={ROUTES.signIn}
                className="bg-surface text-ink hover:bg-paper-2 rounded-full px-7 py-3.5 font-semibold shadow-sm transition-colors"
              >
                Sign in to your school
              </Link>
            </div>
          </div>

          <div className="relative mx-auto h-[360px] w-full max-w-[420px]" aria-hidden="true">
            <div
              data-float
              className="bg-surface absolute top-0 left-0 w-[260px] rounded-3xl p-5 shadow-[0_24px_50px_-20px_rgb(27_29_24/0.4)]"
            >
              <p className="text-muted text-xs font-bold tracking-wide uppercase">Today</p>
              <div className="mt-2 flex items-center gap-4">
                <Ring value={425} max={450} />
                <div>
                  <p className="text-ink text-2xl font-bold">425</p>
                  <p className="text-muted text-xs">of 450 students present</p>
                </div>
              </div>
              <p className="text-bad mt-3 text-xs font-semibold">7 classes still unmarked</p>
            </div>
            <div
              data-float
              className="bg-accent-ink absolute top-28 right-0 w-[230px] rounded-3xl p-5 text-white shadow-[0_24px_50px_-20px_rgb(27_29_24/0.5)]"
            >
              <p className="text-on-dark text-xs font-bold tracking-wide uppercase">
                December fees
              </p>
              <p className="mt-1 text-2xl font-bold">₹4,20,000</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
                <div className="bg-accent-light h-full w-[84%]" />
              </div>
              <p className="text-on-dark mt-2 text-xs">of ₹5,00,000 · ₹80,000 due</p>
            </div>
            <div
              data-float
              className="bg-accent-light text-ink absolute bottom-0 left-8 rounded-2xl px-5 py-4 text-sm font-bold shadow-[0_18px_40px_-20px_rgb(27_29_24/0.4)]"
            >
              Receipt GF-1284 sent to parent ✓
            </div>
          </div>
        </div>
        <p className="text-muted mx-auto mt-8 max-w-[1200px] text-xs">
          Figures shown are sample data.
        </p>
      </div>
    </section>
  );
}

function Sketch({ kind }: { kind: "book" | "bus" | "coin" }) {
  const s = { fill: "none", stroke: "#1b1d18", strokeWidth: 2.4, strokeLinecap: "round" as const };
  return (
    <svg viewBox="0 0 120 90" className="h-24 w-full" aria-hidden="true">
      {kind === "book" ? (
        <>
          <path
            d="M20 22c14-6 28-6 40 2 12-8 26-8 40-2v52c-14-6-28-6-40 2-12-8-26-8-40-2z"
            {...s}
            fill="#cfe0b8"
          />
          <path d="M60 24v52" {...s} />
          <path d="M30 38c8-2 16-1 24 3M30 50c8-2 16-1 24 3" {...s} />
        </>
      ) : null}
      {kind === "bus" ? (
        <>
          <rect x="14" y="22" width="92" height="44" rx="10" {...s} fill="#c99a4b" />
          <path d="M14 42h92M40 22v20M66 22v20M92 22v20" {...s} />
          <circle cx="36" cy="68" r="8" {...s} fill="#f3f1eb" />
          <circle cx="84" cy="68" r="8" {...s} fill="#f3f1eb" />
        </>
      ) : null}
      {kind === "coin" ? (
        <>
          <circle cx="60" cy="45" r="32" {...s} fill="#e9d9b0" />
          <path d="M48 32h26M48 42h26M52 32c14 0 14 18 0 18l16 14" {...s} />
        </>
      ) : null}
    </svg>
  );
}

const TRIO = [
  {
    kind: "book" as const,
    title: "Teachers finish in a tap",
    text: "The current class and date are ready. Mark attendance, post homework and enter marks without hunting for a register.",
  },
  {
    kind: "coin" as const,
    title: "One receipt, every time",
    text: "The clerk records a payment once. The principal's totals update and the parent downloads the same receipt.",
  },
  {
    kind: "bus" as const,
    title: "Families stay in the loop",
    text: "Attendance, leave, homework, results and the school bus, for each linked child and nobody else's.",
  },
];

export function FeatureTrio() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION, () => {
      const ctx = gsap.context(() => {
        gsap.from("[data-card]", {
          y: 50,
          opacity: 0,
          duration: 0.8,
          stagger: 0.14,
          ease: "power3.out",
          scrollTrigger: { trigger: root.current, start: "top 78%" },
        });
      }, root);
      return () => ctx.revert();
    });
    return () => mm.revert();
  }, []);
  return (
    <section ref={root} aria-labelledby="trio-title" className="bg-paper py-16">
      <div className={wrap}>
        <h2
          id="trio-title"
          className="font-display text-ink mx-auto max-w-[22ch] text-center text-[clamp(1.9rem,4vw,3rem)] leading-tight"
        >
          Made for the people who run a school day.
        </h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {TRIO.map((t) => (
            <li
              key={t.title}
              data-card
              className="bg-surface rounded-3xl p-6 shadow-[0_6px_22px_rgb(90_60_20/0.08)]"
            >
              <Sketch kind={t.kind} />
              <h3 className="text-ink mt-3 font-sans text-lg font-bold">{t.title}</h3>
              <p className="text-muted mt-2 text-[0.95rem]">{t.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const TABS = [
  {
    tab: "Attendance",
    eyebrow: "In the classroom",
    title: "Take attendance from Home.",
    text: "Class 7A is already open for today. Mark the register, save once, and the principal's totals and each family's view update at the same moment.",
    points: [
      "Unmarked never means absent",
      "Fix a mistake with a reason",
      "Parents see only their child",
    ],
  },
  {
    tab: "Fees",
    eyebrow: "At the fee desk",
    title: "Collect once, issue one receipt.",
    text: "Find the student, choose cash or online, check the balance, and post. Duplicate entries are blocked and the parent can download the exact same receipt.",
    points: [
      "One receipt per payment",
      "Reversals need approval",
      "Day-end cash matches the register",
    ],
  },
  {
    tab: "Homework",
    eyebrow: "Teacher and student",
    title: "Set it, submit it, reply to it.",
    text: "A teacher posts to a class. Each student sees what is due, submits an answer and gets feedback in the same place.",
    points: [
      "Due dates up front",
      "Retry when a upload fails",
      "Parents see their child's updates",
    ],
  },
  {
    tab: "Results",
    eyebrow: "Exams and reports",
    title: "Marks in, report cards out.",
    text: "Teachers enter subject marks, a reviewer checks the gaps, and each report card is released only when the school says so.",
    points: ["Drafts stay private", "Who approved what is recorded", "Printable report cards"],
  },
];

function PhoneScreen({ tab }: { tab: number }) {
  const row = "bg-paper flex items-center justify-between rounded-xl px-3 py-2 text-[11px]";
  return (
    <div className="bg-surface-muted flex h-full flex-col gap-2 p-3 pt-8 text-[11px]">
      <p className="text-muted text-[10px] font-bold tracking-wide uppercase">
        {
          [
            "Class 7A · Mathematics",
            "December collections",
            "Class 7A · Mathematics",
            "Unit test · Class 7A",
          ][tab]
        }
      </p>
      {tab === 0 ? (
        <>
          <p className="text-ink text-base font-bold">7 students still unmarked</p>
          {["Aarav S.", "Diya M.", "Kabir R.", "Meera D."].map((n, i) => (
            <div key={n} className={row}>
              <span>{n}</span>
              <span className={i === 2 ? "text-bad font-bold" : "text-ok font-bold"}>
                {i === 2 ? "Absent" : "Present"}
              </span>
            </div>
          ))}
          <div className="bg-accent mt-auto rounded-full py-2 text-center font-bold text-white">
            Save attendance
          </div>
        </>
      ) : null}
      {tab === 1 ? (
        <>
          <p className="text-ink text-base font-bold">₹4,20,000 of ₹5,00,000</p>
          <div className="h-2 overflow-hidden rounded-full bg-black/10">
            <div className="bg-accent h-full w-[84%]" />
          </div>
          <div className={row}>
            <span>Riya Sharma · 7A</span>
            <b>₹2,500</b>
          </div>
          <div className={row}>
            <span>Receipt</span>
            <b>GF-1284</b>
          </div>
          <div className={row}>
            <span>Outstanding</span>
            <b className="text-bad">₹80,000</b>
          </div>
          <div className="bg-accent mt-auto rounded-full py-2 text-center font-bold text-white">
            Issue receipt
          </div>
        </>
      ) : null}
      {tab === 2 ? (
        <>
          <p className="text-ink text-base font-bold">Fractions · Exercise 4.2</p>
          <div className={row}>
            <span>Due</span>
            <b>Tomorrow</b>
          </div>
          <div className={row}>
            <span>Question 5</span>
            <b className="text-accent-ink">Open</b>
          </div>
          <div className={row}>
            <span>Submitted</span>
            <b>21 of 32</b>
          </div>
          <div className="bg-paper text-muted rounded-xl p-3">
            “Show your working for each step.”
          </div>
          <div className="bg-accent mt-auto rounded-full py-2 text-center font-bold text-white">
            Submit answer
          </div>
        </>
      ) : null}
      {tab === 3 ? (
        <>
          <p className="text-ink text-base font-bold">Report card ready</p>
          {[
            ["Mathematics", "86"],
            ["Science", "91"],
            ["English", "78"],
            ["Hindi", "82"],
          ].map(([s, m]) => (
            <div key={s} className={row}>
              <span>{s}</span>
              <b>{m}/100</b>
            </div>
          ))}
          <div className="bg-accent mt-auto rounded-full py-2 text-center font-bold text-white">
            Release to families
          </div>
        </>
      ) : null}
    </div>
  );
}

/**
 * A pinned scene on wide screens: scrolling walks the tabs and the phone changes screen. On phones
 * and with reduced motion nothing is pinned; the tabs are simply buttons.
 */
export function PlannerScene() {
  const root = useRef<HTMLElement>(null);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(`(min-width: 961px) and ${MOTION}`, () => {
      let last = 0;
      const st = ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: `+=${TABS.length * 70}%`,
        pin: true,
        onUpdate: (self) => {
          const i = Math.min(TABS.length - 1, Math.floor(self.progress * TABS.length));
          if (i !== last) {
            last = i;
            setTab(i);
          }
        },
      });
      return () => st.kill();
    });
    return () => mm.revert();
  }, []);

  const t = TABS[tab]!;
  return (
    <section
      ref={root}
      aria-labelledby="planner-title"
      className="bg-paper-2 flex min-h-[640px] items-center py-14 lg:min-h-screen"
    >
      <div className={`${wrap} grid items-center gap-10 lg:grid-cols-[1fr_0.8fr]`}>
        <div>
          <div role="tablist" aria-label="School day" className="mb-6 flex flex-wrap gap-2">
            {TABS.map((x, i) => (
              <button
                key={x.tab}
                role="tab"
                aria-selected={i === tab}
                onClick={() => setTab(i)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  i === tab ? "bg-accent text-white" : "bg-surface text-ink hover:bg-paper"
                }`}
              >
                {x.tab}
              </button>
            ))}
          </div>
          <p className="text-accent-ink text-sm font-bold tracking-wide uppercase">{t.eyebrow}</p>
          <h2
            id="planner-title"
            key={t.title}
            className="font-display text-ink mt-2 text-[clamp(2rem,4.4vw,3.4rem)] leading-[1.05]"
          >
            {t.title}
          </h2>
          <p className="text-muted mt-4 max-w-[48ch] text-[1.02rem]">{t.text}</p>
          <ul className="mt-5 grid gap-2">
            {t.points.map((p) => (
              <li key={p} className="text-ink flex items-center gap-2 font-semibold">
                <span className="bg-accent-light text-ink grid size-5 place-items-center rounded-full text-xs">
                  ✓
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="mx-auto">
          <div className="bg-ink w-[250px] rounded-[36px] p-2 shadow-[0_30px_60px_-24px_rgb(27_29_24/0.6)]">
            <div className="h-[470px] overflow-hidden rounded-[28px]">
              <PhoneScreen tab={tab} />
            </div>
          </div>
          <p className="text-muted mt-3 text-center text-xs">Sample data for illustration.</p>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  [
    "Book a demo",
    "Tell us about your school. We call you back and walk through your own classes and fee plans.",
  ],
  ["Choose a plan", "Pick the plan and the number of days. ZAQSA confirms payment with you."],
  [
    "We set it up once",
    "The ZAQSA team adds your school, with its own address, in a private panel.",
  ],
  [
    "Two private invites",
    "The owner and the principal each get a personal link and choose their own password.",
  ],
];

export function HowStarts() {
  return (
    <section aria-labelledby="start-title" className="bg-paper py-16">
      <div className={wrap}>
        <h2
          id="start-title"
          className="font-display text-ink text-center text-[clamp(1.9rem,4vw,3rem)] leading-tight"
        >
          How a school gets started.
        </h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-4">
          {STEPS.map(([h, p], i) => (
            <li
              key={h}
              className="bg-surface rounded-3xl p-5 shadow-[0_6px_22px_rgb(90_60_20/0.08)]"
            >
              <span className="bg-ink grid size-9 place-items-center rounded-full text-sm font-bold text-white">
                {i + 1}
              </span>
              <h3 className="text-ink mt-3 font-sans font-bold">{h}</h3>
              <p className="text-muted mt-1 text-[0.9rem]">{p}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
