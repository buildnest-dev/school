"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ConsentNotice } from "@/components/app/consent-notice";
import { demoRequestSchema, ROLE_OPTIONS, type DemoRequest } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { boardValue, usePublicBoards } from "@/lib/use-public-boards";

const inputClass =
  "border-line text-ink hover:border-accent focus-visible:border-accent aria-[invalid=true]:border-red-600 min-h-[46px] w-full rounded-lg border bg-white px-3 transition-colors";

/**
 * Demo request form. It checks the fields in the browser, then sends them to the public lead
 * endpoint, which stores a new lead for the ZAQSA team. The endpoint limits how often one address
 * can send, and the hidden "website" field is a trap for bots: people never fill it in.
 */
export function DemoForm() {
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState("");
  const [consent, setConsent] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<DemoRequest>({
    resolver: zodResolver(demoRequestSchema),
    defaultValues: {
      name: "",
      email: "",
      school: "",
      phone: "",
      address: "",
      board: "",
      boardOther: "",
      role: ROLE_OPTIONS[0],
    },
  });

  const boards = usePublicBoards();
  const national = boards.filter((b) => b.kind !== "state");
  const state = boards.filter((b) => b.kind === "state");
  const onSubmit = async (v: DemoRequest) => {
    setFailed("");
    if (!consent) return setFailed("Please tick the consent box to send your details.");
    try {
      const trap =
        (document.getElementById("demo-website") as HTMLInputElement | null)?.value ?? "";
      const res = await fetch("/api/public/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: v.name,
          email: v.email,
          organisation: v.school,
          phone: v.phone,
          address: v.address,
          board: boardValue(v.board, v.boardOther),
          productKey: "school",
          message: `Role: ${v.role}`,
          consent,
          website: trap,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        setFailed(
          res.status === 429
            ? "Too many requests from this device. Please try again in a few minutes."
            : (body.message ?? "Could not send your request. Please try again."),
        );
        return;
      }
      setDone(true);
      reset();
      setConsent(false);
    } catch {
      setFailed("Could not reach the server. Please check your connection and try again.");
    }
  };

  const field = (name: keyof DemoRequest, label: string, type = "text", autoComplete?: string) => (
    <div>
      <label htmlFor={`demo-${name}`} className="text-ink mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={`demo-${name}`}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `demo-${name}-err` : undefined}
        className={inputClass}
        {...register(name)}
      />
      {errors[name] ? (
        <p id={`demo-${name}-err`} className="mt-1.5 text-[0.82rem] text-red-700">
          {errors[name]?.message}
        </p>
      ) : null}
    </div>
  );

  return (
    <form
      id="demo-form"
      noValidate
      aria-labelledby="demo-form-title"
      onSubmit={handleSubmit(onSubmit)}
      className="bg-surface border-line grid gap-4 rounded-2xl border p-6 shadow-[0_18px_50px_-24px_rgb(27_29_24/0.35)] lg:p-8"
    >
      <h3 id="demo-form-title" className="text-ink font-sans text-[1.4rem] font-bold">
        Request a demo
      </h3>
      {field("name", "Your name", "text", "name")}
      {field("email", "Work email", "email", "email")}
      {field("school", "School or group name", "text", "organization")}
      {field("phone", "Mobile number", "tel", "tel")}
      {field("address", "School address", "text", "street-address")}
      <div>
        <label htmlFor="demo-board" className="text-ink mb-1.5 block text-sm font-semibold">
          Board of your school
        </label>
        <select id="demo-board" className={inputClass} {...register("board")}>
          <option value="">Choose your board</option>
          {national.map((b) => (
            <option key={b.code} value={b.code}>
              {b.code}
            </option>
          ))}
          {state.length ? (
            <optgroup label="State boards">
              {state.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.name}
                </option>
              ))}
            </optgroup>
          ) : null}
          <option value="OTHER">Other (type it below)</option>
        </select>
        {errors.board ? (
          <p className="mt-1.5 text-[0.82rem] text-red-700">{errors.board.message}</p>
        ) : null}
      </div>
      {watch("board") === "OTHER" ? field("boardOther", "Name of your board") : null}
      <div>
        <label htmlFor="demo-role" className="text-ink mb-1.5 block text-sm font-semibold">
          Your role
        </label>
        <select id="demo-role" className={inputClass} {...register("role")}>
          {ROLE_OPTIONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <ConsentNotice
        id="demo-consent"
        checked={consent}
        onChange={(e) => setConsent(e.target.checked)}
      />
      <button
        type="submit"
        disabled={isSubmitting}
        className="bg-accent hover:bg-accent-ink min-h-[50px] w-full rounded-xl px-6 text-base font-bold text-white transition-colors disabled:cursor-wait disabled:opacity-60"
      >
        {isSubmitting ? "Sending…" : "Send request"}
      </button>
      <p
        role="status"
        aria-live="polite"
        className={cn("text-accent-ink min-h-[1.2em] text-[0.9rem] font-semibold")}
      >
        {done ? "Thank you. The ZAQSA team will contact you soon." : ""}
      </p>
      {failed ? (
        <p role="alert" className="text-[0.9rem] text-red-700">
          {failed}
        </p>
      ) : null}
      <input
        id="demo-website"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
      />
    </form>
  );
}
