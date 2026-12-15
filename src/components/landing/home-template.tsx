"use client";

import type { ReactNode } from "react";
import SchoolTemplate from "./school-template";

/** The home page: the scroll-driven template, with the demo button scrolling to the demo form. */
export function HomeTemplate({ after }: { after: ReactNode }) {
  const toDemo = () => {
    const el = document.getElementById("demo");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(
      () => document.getElementById("demo-name")?.focus({ preventScroll: true }),
      700,
    );
  };
  return <SchoolTemplate theme="light" className="school-fpt" onDownload={toDemo} after={after} />;
}
