"use client";

import Link from "next/link";
import { ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { Files } from "../shared/files";
import { DOC_LABEL, FILE_SECTIONS, readPath } from "./admission-form";

interface Item {
  studentId: string;
  name: string;
  admissionNo: string;
  classSection: string;
  admittedOn: string;
  needsBus: boolean;
  hasSeat: boolean;
  guardian: { name: string; phone: string | null } | null;
  file: Record<string, unknown>;
}

const TODO: Record<string, { text: string; href?: string; link?: string }> = {
  accountant: {
    text: "Raise the admission and tuition fee for each new student. The fee category and any bus fee are below.",
    href: "/school/fees/ledger",
    link: "Open the student ledger",
  },
  librarian: {
    text: "Each new student is a library member and can borrow books.",
    href: "/school/library/loans",
    link: "Open issues and returns",
  },
  transport: {
    text: "These students asked for the school bus. Give each a route and stop.",
    href: "/school/transport/routes",
    link: "Open routes",
  },
  teacher: {
    text: "New students in your class. Add them to your register and note the medical details.",
  },
  office: { text: "Everything the admission cell recorded, as each desk sees it." },
};

/** What the admission cell filled in for each newly admitted student, limited to this desk. */
export function NewAdmissions() {
  const r = useAsync(
    () => apiRequest<{ desk: string; items: Item[] }>("/admissions/new-students"),
    [],
  );
  if (r.error) return <ErrorState message={r.error.message} onRetry={r.reload} />;
  if (!r.data) return <LoadingBlock label="Loading new admissions" />;
  const { desk, items } = r.data;
  const todo = TODO[desk] ?? TODO.office!;
  return (
    <div className="grid gap-4">
      <div className="border-line bg-surface rounded-2xl border p-4 text-sm">
        <p>{todo.text}</p>
        {todo.href ? (
          <Link
            href={todo.href}
            className="text-accent-ink mt-1 inline-block font-semibold underline"
          >
            {todo.link}
          </Link>
        ) : null}
      </div>
      {items.length === 0 ? (
        <p className="text-muted">
          No new admissions yet. They appear here as soon as a student is admitted.
        </p>
      ) : (
        items.map((s) => (
          <article key={s.studentId} className="border-line bg-surface rounded-2xl border p-5">
            <header className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-ink font-sans text-lg font-bold">{s.name}</h2>
              <p className="text-muted text-sm">
                {s.admissionNo} · {s.classSection} · admitted {s.admittedOn}
              </p>
            </header>
            <p className="mt-1 flex flex-wrap gap-2 text-xs">
              {s.guardian ? (
                <span className="bg-paper-2 rounded-full px-2.5 py-1">
                  {s.guardian.name} {s.guardian.phone ? `· ${s.guardian.phone}` : ""}
                </span>
              ) : null}
              {s.needsBus ? (
                <span className="bg-accent-light text-ink rounded-full px-2.5 py-1">
                  Bus {s.hasSeat ? "· seat given" : "· needs a route"}
                </span>
              ) : null}
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {FILE_SECTIONS.filter((sec) => s.file[sec.key] !== undefined).map((sec) => {
                const rows = sec.specs
                  .map((f) => [f.label, readPath(s.file, f.p)] as const)
                  .filter(([, v]) => v);
                if (!rows.length) return null;
                return (
                  <section key={sec.key} className="bg-paper rounded-xl p-3">
                    <h3 className="text-ink font-sans text-xs font-bold tracking-wide uppercase">
                      {sec.title}
                    </h3>
                    <dl className="mt-1.5 grid gap-1 text-[0.85rem]">
                      {rows.map(([k, v]) => (
                        <div
                          key={k}
                          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-2"
                        >
                          <dt className="text-muted">{k}</dt>
                          <dd className="text-ink font-medium break-words">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                );
              })}
              <section className="bg-paper rounded-xl p-3 sm:col-span-2">
                <h3 className="text-ink font-sans text-xs font-bold tracking-wide uppercase">
                  Photo and documents
                </h3>
                <div className="mt-1.5">
                  <Files entity="student" entityId={s.studentId} />
                </div>
              </section>
              {Array.isArray(s.file.documents) ? (
                <section className="bg-paper rounded-xl p-3">
                  <h3 className="text-ink font-sans text-xs font-bold tracking-wide uppercase">
                    Documents received
                  </h3>
                  <p className="mt-1.5 text-[0.85rem]">
                    {(s.file.documents as string[]).map((k) => DOC_LABEL[k] ?? k).join(", ") ||
                      "None recorded"}
                  </p>
                </section>
              ) : null}
            </div>
          </article>
        ))
      )}
    </div>
  );
}
