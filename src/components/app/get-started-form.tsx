"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ConsentNotice } from "@/components/app/consent-notice";
import { demoRequestSchema, ROLE_OPTIONS, type DemoRequest } from "@/lib/schemas";
import { boardValue, usePublicBoards } from "@/lib/use-public-boards";

const NEU_INPUT =
  "w-full h-11 rounded-full bg-[#eff2f6] px-4 text-[0.9rem] text-[#191158] placeholder:text-[#8f98ab] outline-none transition-shadow shadow-[inset_3px_3px_7px_rgba(163,177,198,0.45),inset_-3px_-3px_7px_rgba(255,255,255,0.95)] focus:ring-2 focus:ring-[#191158]/25";

const NEU_SELECT =
  "w-full h-11 rounded-full bg-[#eff2f6] px-4 pr-8 text-[0.9rem] text-[#191158] outline-none transition-shadow shadow-[inset_3px_3px_7px_rgba(163,177,198,0.45),inset_-3px_-3px_7px_rgba(255,255,255,0.95)] focus:ring-2 focus:ring-[#191158]/25";

const NEU_BUTTON =
  "w-full h-12 cursor-pointer rounded-full bg-[#f4f6fa] text-[#191158] text-[1rem] font-bold tracking-tight transition-all duration-200 shadow-[7px_7px_16px_rgba(163,177,198,0.52),-7px_-7px_16px_rgba(255,255,255,0.98)] hover:bg-[#191158] hover:text-white hover:shadow-[0_14px_28px_-10px_rgba(25,17,88,0.55)] hover:-translate-y-0.5 active:translate-y-0 active:bg-[#120c42] active:text-white disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:bg-[#f4f6fa] disabled:hover:text-[#191158]";

const LABEL_CLS =
  "pl-2 text-[0.68rem] font-semibold tracking-wider text-[#262b40] uppercase";

/**
 * Sign-up. Schools are not self-serve: this sends a request to the ZAQSA team (same public lead
 * endpoint as the demo form), who then set up the school and send the owner a login.
 */
export function GetStartedForm() {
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
      const trap = (document.getElementById("gs-website") as HTMLInputElement | null)?.value ?? "";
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
          message: `Sign-up request. Role: ${v.role}`,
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
    } catch {
      setFailed("Could not reach the server. Please check your connection and try again.");
    }
  };

  if (done) {
    return (
      <div className="grid gap-4 text-center">
        <h1 className="font-sans text-[1.6rem] font-semibold tracking-tight text-[#191158]">
          Request received
        </h1>
        <p className="text-sm text-[#5d6682]">
          Thank you. The ZAQSA team will contact you soon to set up your school and send your login.
        </p>
        <div className="pt-2">
          <Link href="/" className={`${NEU_BUTTON} inline-flex items-center justify-center`}>
            Back to the website
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3.5">
      <div className="mb-1 text-center">
        <h1 className="font-sans text-[1.55rem] leading-tight font-semibold tracking-tight text-[#191158]">
          Get your school started
        </h1>
        <p className="mt-1 text-xs text-[#5d6682]">
          Tell us about your school. We set it up for you and send the owner a login.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1">
          <label htmlFor="gs-name" className={LABEL_CLS}>
            Your name <span className="text-red-500">*</span>
          </label>
          <input
            id="gs-name"
            autoComplete="name"
            placeholder="Ravi Mehta"
            {...register("name")}
            className={NEU_INPUT}
          />
          {errors.name?.message ? (
            <p className="pl-2 text-xs text-red-600">{errors.name.message}</p>
          ) : null}
        </div>

        <div className="grid gap-1">
          <label htmlFor="gs-email" className={LABEL_CLS}>
            Work email <span className="text-red-500">*</span>
          </label>
          <input
            id="gs-email"
            type="email"
            autoComplete="email"
            placeholder="name@school.edu"
            {...register("email")}
            className={NEU_INPUT}
          />
          {errors.email?.message ? (
            <p className="pl-2 text-xs text-red-600">{errors.email.message}</p>
          ) : null}
        </div>

        <div className="grid gap-1">
          <label htmlFor="gs-school" className={LABEL_CLS}>
            School or group name <span className="text-red-500">*</span>
          </label>
          <input
            id="gs-school"
            autoComplete="organization"
            placeholder="Sunrise Public School"
            {...register("school")}
            className={NEU_INPUT}
          />
          {errors.school?.message ? (
            <p className="pl-2 text-xs text-red-600">{errors.school.message}</p>
          ) : null}
        </div>

        <div className="grid gap-1">
          <label htmlFor="gs-phone" className={LABEL_CLS}>
            Mobile number <span className="text-red-500">*</span>
          </label>
          <input
            id="gs-phone"
            type="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            {...register("phone")}
            className={NEU_INPUT}
          />
          {errors.phone?.message ? (
            <p className="pl-2 text-xs text-red-600">{errors.phone.message}</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-1">
        <label htmlFor="gs-address" className={LABEL_CLS}>
          School address <span className="text-red-500">*</span>
        </label>
        <input
          id="gs-address"
          autoComplete="street-address"
          placeholder="City, State"
          {...register("address")}
          className={NEU_INPUT}
        />
        {errors.address?.message ? (
          <p className="pl-2 text-xs text-red-600">{errors.address.message}</p>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1">
          <label htmlFor="gs-board" className={LABEL_CLS}>
            Board of your school <span className="text-red-500">*</span>
          </label>
          <select id="gs-board" {...register("board")} className={NEU_SELECT}>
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
          {errors.board?.message ? (
            <p className="pl-2 text-xs text-red-600">{errors.board.message}</p>
          ) : null}
        </div>

        <div className="grid gap-1">
          <label htmlFor="gs-role" className={LABEL_CLS}>
            Your role
          </label>
          <select id="gs-role" {...register("role")} className={NEU_SELECT}>
            {ROLE_OPTIONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      {watch("board") === "OTHER" ? (
        <div className="grid gap-1">
          <label htmlFor="gs-board-other" className={LABEL_CLS}>
            Name of your board <span className="text-red-500">*</span>
          </label>
          <input id="gs-board-other" {...register("boardOther")} className={NEU_INPUT} />
          {errors.boardOther?.message ? (
            <p className="pl-2 text-xs text-red-600">{errors.boardOther.message}</p>
          ) : null}
        </div>
      ) : null}

      <div className="px-1">
        <ConsentNotice
          id="gs-consent"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
      </div>

      {failed ? (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-3.5 py-2 text-center text-xs font-medium text-red-700"
        >
          {failed}
        </p>
      ) : null}

      <button type="submit" disabled={isSubmitting} className={NEU_BUTTON}>
        {isSubmitting ? "Sending…" : "Request access"}
      </button>

      <input
        id="gs-website"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
      />

      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 pt-1 text-xs text-[#5c6582]">
        <span>
          Already have a login?{" "}
          <Link href="/sign-in" className="font-semibold text-[#191158] hover:underline">
            Sign in
          </Link>
        </span>
        <Link href="/" className="hover:text-[#191158] hover:underline">
          Back to the website
        </Link>
      </p>
    </form>
  );
}
