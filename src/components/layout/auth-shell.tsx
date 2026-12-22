import type { ReactNode } from "react";
import { LoginIllustration } from "@/components/app/login-illustration";
import { BrandLogo } from "./brand-logo";

/**
 * Split-card neumorphic auth frame matching the sign-in page: deep-indigo illustration panel on the
 * left and clean cool-white form surface on the right.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main
      id="main"
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#eef1f6] p-0 sm:p-5 lg:p-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-6 right-3 hidden grid-cols-3 gap-2 opacity-35 lg:grid"
      >
        {Array.from({ length: 18 }).map((_, i) => (
          <span key={i} className="size-1 rounded-full bg-[#191158]" />
        ))}
      </div>

      <section className="grid min-h-screen w-full overflow-hidden bg-[#eff2f6] sm:min-h-[640px] sm:max-w-[1120px] sm:rounded-[28px] sm:shadow-[0_28px_70px_-30px_rgba(25,17,88,0.28)] lg:grid-cols-[minmax(0,40%)_minmax(0,60%)]">
        <aside className="relative hidden overflow-hidden bg-[#191158] lg:flex lg:rounded-r-[2.5rem]">
          <LoginIllustration />
        </aside>

        <div className="flex flex-col items-center justify-center px-6 py-10 sm:px-10 lg:px-12">
          <div className="w-full max-w-[540px]">
            <div className="mb-5 flex justify-center">
              <BrandLogo imgClassName="h-12 w-auto sm:h-14" />
            </div>
            {children}
          </div>
        </div>
      </section>
    </main>
  );
}
