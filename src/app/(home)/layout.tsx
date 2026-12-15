import { Inter, Instrument_Serif } from "next/font/google";
import type { ReactNode } from "react";

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-instrument",
  display: "swap",
});
const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

/** The home page brings its own floating menu and footer, so it skips the shared site header. */
export default function HomeLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${serif.variable} ${sans.variable}`}>
      <a
        href="#main"
        className="bg-ink fixed top-[-60px] left-4 z-[100] rounded-sm px-4 py-2.5 text-white transition-[top] focus:top-3"
      >
        Skip to main content
      </a>
      <div id="main">{children}</div>
    </div>
  );
}
