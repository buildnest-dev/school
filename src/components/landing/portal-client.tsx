"use client";

import { ChevronRight, Search } from "@/components/ui/icons";
import { useState, type FormEvent } from "react";
import { CAPABILITIES, featureId, ROLES } from "@/lib/data/content";

const selectClass =
  "w-full appearance-none bg-transparent pr-6 text-[0.92rem] text-muted outline-none cursor-pointer";

/**
 * "Find what you need": pick who you are and/or a module, and the page scrolls to that part.
 * A module wins over a role when both are chosen; with neither, it opens the demo form.
 */
export function FinderBar() {
  const [role, setRole] = useState("");
  const [feature, setFeature] = useState("");

  const go = (e: FormEvent) => {
    e.preventDefault();
    const target = feature ? featureId(feature) : role ? `role-${role}` : "demo";
    const el = document.getElementById(target);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("ring-accent", "ring-2");
    window.setTimeout(() => el.classList.remove("ring-accent", "ring-2"), 1800);
  };

  const cell = (id: string, label: string, child: React.ReactNode) => (
    <div className="md:border-line relative min-w-0 flex-1 px-5 py-2.5 md:border-l md:first:border-l-0">
      <label htmlFor={id} className="text-ink block text-[0.75rem] font-bold">
        {label}
      </label>
      {child}
      <ChevronRight
        aria-hidden="true"
        className="text-muted pointer-events-none absolute right-4 bottom-3 size-4 rotate-90"
      />
    </div>
  );

  return (
    <form
      onSubmit={go}
      aria-label="Find the right part of ZAQSA School"
      className="border-line bg-surface mx-auto flex w-full max-w-[720px] flex-col gap-1 rounded-3xl border p-2 shadow-[0_8px_30px_rgb(27_29_24/0.08)] md:flex-row md:items-center md:rounded-full"
    >
      {cell(
        "finder-role",
        "I am a",
        <select
          id="finder-role"
          className={selectClass}
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="">Anyone at school</option>
          {ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>,
      )}
      {cell(
        "finder-feature",
        "I need",
        <select
          id="finder-feature"
          className={selectClass}
          value={feature}
          onChange={(e) => setFeature(e.target.value)}
        >
          <option value="">Any module</option>
          {CAPABILITIES.map((c) => (
            <option key={c.title} value={c.title}>
              {c.title}
            </option>
          ))}
        </select>,
      )}
      <button
        type="submit"
        aria-label="Show me"
        className="bg-ink hover:bg-ink-2 m-1 inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 font-semibold text-white transition-colors md:size-12 md:px-0"
      >
        <Search className="size-5" aria-hidden="true" />
        <span className="md:sr-only">Show me</span>
      </button>
    </form>
  );
}
