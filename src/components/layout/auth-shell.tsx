import { CalendarCheck, Coins, GraduationCap, ShieldCheck, type LucideIcon } from "@/components/ui/icons";
import type { ReactNode } from "react";
import { BrandLogo } from "./brand-logo";

const POINTS: { icon: LucideIcon; text: string }[] = [
  { icon: GraduationCap, text: "Admissions, students and staff in one place" },
  { icon: CalendarCheck, text: "Attendance a teacher finishes in a tap" },
  { icon: Coins, text: "One receipt per payment, for the family too" },
  { icon: ShieldCheck, text: "Each school's records stay private to that school" },
];

/**
 * Frame for sign-in and sign-up: a rounded paper card on the left with the story and a few sample
 * figures, the form on a clean surface on the right. Same look as the home page.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main
      id="main"
      className="bg-paper min-h-screen p-3 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-3"
    >
      <aside className="relative hidden flex-col justify-between gap-10 overflow-hidden rounded-[32px] bg-gradient-to-br from-[#ebe8df] via-[#f3f1eb] to-[#e0e9d1] p-10 lg:flex xl:p-14">
        <BrandLogo />
        <div className="grid gap-6">
          <h2 className="font-display text-ink text-[clamp(2.2rem,3.6vw,3.2rem)] leading-[1.05] tracking-tight">
            One calm place to run your school.
          </h2>
          <ul className="grid gap-3">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="text-ink flex items-center gap-3 font-semibold">
                <span
                  aria-hidden="true"
                  className="bg-surface text-accent-ink grid size-10 flex-none place-items-center rounded-full shadow-sm"
                >
                  <Icon className="size-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap items-end gap-3" aria-hidden="true">
          <div className="bg-surface rounded-3xl p-4 shadow-[0_18px_40px_-22px_rgb(27_29_24/0.4)]">
            <p className="text-muted text-[0.7rem] font-bold tracking-wide uppercase">Today</p>
            <p className="text-ink text-2xl font-bold">425 present</p>
          </div>
          <div className="bg-ink rounded-3xl p-4 text-white shadow-[0_18px_40px_-22px_rgb(27_29_24/0.5)]">
            <p className="text-on-dark text-[0.7rem] font-bold tracking-wide uppercase">
              December fees
            </p>
            <p className="text-2xl font-bold">₹4,20,000</p>
          </div>
          <p className="text-muted text-xs">Sample figures</p>
        </div>
      </aside>
      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="bg-surface border-line grid w-full max-w-xl gap-6 rounded-[28px] border p-6 shadow-[0_6px_22px_rgb(90_60_20/0.08)] sm:p-9">
          <BrandLogo className="lg:hidden" />
          {children}
        </div>
      </div>
    </main>
  );
}
