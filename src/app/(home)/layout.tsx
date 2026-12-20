import type { ReactNode } from "react";
import { CookieBanner } from "@/components/app/cookie-banner";

/** The home page brings its own floating menu and footer, so it skips the shared site header. */
export default function HomeLayout({ children }: { children: ReactNode }) {
  return (
    <div>
      <a
        href="#main"
        className="bg-ink fixed top-[-60px] left-4 z-[100] rounded-sm px-4 py-2.5 text-white transition-[top] focus:top-3"
      >
        Skip to main content
      </a>
      <div id="main">{children}</div>
      <CookieBanner />
    </div>
  );
}
