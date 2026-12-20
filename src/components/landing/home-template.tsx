"use client";

import type { ReactNode } from "react";
import SchoolTemplate from "./school-template";

const NAV = [
  { label: "Platform", href: "#platform" },
  { label: "Admissions", href: "#admission" },
  { label: "Modules", href: "#features" },
  { label: "Roles", href: "#roles" },
];

const FOOTER = {
  columns: [
    {
      title: "Product",
      links: [
        { label: "Platform", href: "#platform" },
        { label: "Modules", href: "#features" },
        { label: "Who it's for", href: "#roles" },
      ],
    },
    {
      title: "Get started",
      links: [
        { label: "Book a demo", href: "#demo" },
        { label: "Get started", href: "/get-started" },
      ],
    },
    {
      title: "Help",
      links: [
        { label: "Help centre", href: "/info/help" },
        { label: "Contact", href: "/info/contact" },
        { label: "FAQ", href: "/info/faq" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "Privacy", href: "/info/privacy" },
        { label: "Terms", href: "/info/terms" },
        { label: "Cookies", href: "/info/cookies" },
      ],
    },
  ],
  social: [],
  note: "Screens on this page are from our demo school, with demo data.",
};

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
  return (
    <SchoolTemplate
      theme="light"
      className="school-fpt"
      onDownload={toDemo}
      hideSignIn
      after={after}
      nav={NAV}
      showcase={null}
      bento={null}
      cook={null}
      categories={null}
      resources={null}
      footer={FOOTER}
    />
  );
}
