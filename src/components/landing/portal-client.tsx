"use client";

import { ChevronRight, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  AcademicsPreview,
  CommunicationPreview,
  FinancePreview,
  InstitutionPreview,
} from "@/components/landing/showcase-previews";
import { CAPABILITIES, featureId, ROLES, SHOWCASE_STAGES } from "@/lib/data/content";
import { cn } from "@/lib/utils";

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
      className="border-line bg-surface mx-auto flex w-full max-w-[720px] flex-col gap-1 rounded-3xl border p-2 shadow-[0_8px_30px_rgb(58_29_18/0.08)] md:flex-row md:items-center md:rounded-full"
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

const PREVIEWS = [InstitutionPreview, AcademicsPreview, FinancePreview, CommunicationPreview];

/** Product tour: a list of the four views on the left, the selected view's preview on the right. */
export function ViewsPanel() {
  const [active, setActive] = useState(0);
  const Preview = PREVIEWS[active] ?? InstitutionPreview;
  const stage = SHOWCASE_STAGES[active] ?? SHOWCASE_STAGES[0];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)]">
      <div role="tablist" aria-label="Product views" className="grid content-start gap-3">
        {SHOWCASE_STAGES.map((s, i) => (
          <button
            key={s.nav}
            id={`view-tab-${i}`}
            role="tab"
            type="button"
            aria-selected={active === i}
            aria-controls="view-panel"
            onClick={() => setActive(i)}
            className={cn(
              "flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-left transition-colors",
              active === i
                ? "border-accent bg-surface-muted"
                : "border-line bg-surface hover:border-ink/30",
            )}
          >
            <span
              className={cn(
                "grid size-9 flex-none place-items-center rounded-full text-sm font-bold",
                active === i ? "bg-accent-light text-ink" : "bg-paper-2 text-ink",
              )}
            >
              {i + 1}
            </span>
            <span>
              <span className="text-ink block font-semibold">{s.nav}</span>
              <span className="text-muted block text-[0.82rem]">{s.title}</span>
            </span>
          </button>
        ))}
      </div>
      <div
        id="view-panel"
        role="tabpanel"
        aria-labelledby={`view-tab-${active}`}
        className="bg-paper-2 grid gap-5 rounded-3xl p-4 sm:p-6"
      >
        <div className="min-w-0 overflow-hidden rounded-2xl">
          <Preview />
        </div>
        <div className="px-1">
          <p className="text-ink font-semibold">{stage.title}</p>
          <p className="text-muted mt-1 text-[0.92rem]">{stage.body}</p>
        </div>
      </div>
    </div>
  );
}
