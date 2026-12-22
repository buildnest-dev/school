"use client";

import { Eye, EyeOff, FlaskConical } from "@/components/ui/icons";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/shared/blocks";
import { AREA_ROOT, ROLE_AREA, ROLE_LABEL } from "@/config/screens";
import { env } from "@/config/env";
import { useSession } from "@/hooks/use-session";
import { ApiError } from "@/lib/api/client";
import { BRAND } from "@/lib/site";
import { PERSONAS } from "@/mocks/data";
import { LoginIllustration } from "./login-illustration";

/** The address never changes while the page is open. */
const noChange = () => () => { };

const NEU_INPUT =
  "w-full h-12 rounded-full bg-[#eff2f6] px-5 text-[0.95rem] text-[#191158] placeholder:text-[#8f98ab] outline-none transition-shadow shadow-[inset_3px_3px_7px_rgba(163,177,198,0.45),inset_-3px_-3px_7px_rgba(255,255,255,0.95)] focus:ring-2 focus:ring-[#191158]/25";

const NEU_BUTTON =
  "w-full h-12 cursor-pointer rounded-full bg-[#f4f6fa] text-[#191158] text-[1.02rem] font-bold tracking-tight transition-all duration-200 shadow-[7px_7px_16px_rgba(163,177,198,0.52),-7px_-7px_16px_rgba(255,255,255,0.98)] hover:bg-[#191158] hover:text-white hover:shadow-[0_14px_28px_-10px_rgba(25,17,88,0.55)] hover:-translate-y-0.5 active:translate-y-0 active:bg-[#120c42] active:text-white active:shadow-[0_6px_14px_-6px_rgba(25,17,88,0.5)] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:bg-[#f4f6fa] disabled:hover:text-[#191158] disabled:hover:shadow-[7px_7px_16px_rgba(163,177,198,0.52),-7px_-7px_16px_rgba(255,255,255,0.98)]";

/**
 * Sign-in entry point. Split-card neumorphic layout with deep-indigo illustration panel on the left
 * and clean cool-white form on the right. Preserves full API auth, MFA, team-host approval and mock
 * role-picker modes.
 */
export function DevSignIn() {
  const { devSignIn, signIn, user } = useSession();
  const [form, setForm] = useState({ email: "", password: "", code: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [needsCode, setNeedsCode] = useState(false);
  /** Set for ZAQSA team sign-in: the request is waiting for an admin to approve it. */
  const [waiting, setWaiting] = useState<string | null>(null);
  const [remember, setRemember] = useState(false);
  // The server cannot see the address, so the first render matches it and the browser corrects it.
  const onTeamHost = useSyncExternalStore(
    noChange,
    () => window.location.hostname.startsWith("team."),
    () => false,
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const me = await signIn(
        form.email.trim(),
        form.password,
        needsCode ? form.code.trim() : undefined,
        onTeamHost ? remember : undefined,
      );
      router.push(AREA_ROOT[ROLE_AREA[me.role]]);
    } catch (err) {
      if (err instanceof ApiError && err.code === "mfa_required") {
        setNeedsCode(true);
        setError(null);
      } else if (err instanceof ApiError && err.code === "approval_required") {
        setNeedsCode(true);
        setWaiting(err.message);
        setError(null);
      } else if (err instanceof ApiError && err.code === "approval_invalid") {
        setNeedsCode(false);
        setWaiting(null);
        setForm((f) => ({ ...f, code: "" }));
        setError(err.message);
      } else {
        setError(err instanceof ApiError ? err.message : "Could not sign in. Try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  const go = (id: string) => {
    const p = PERSONAS.find((x) => x.id === id);
    if (!p) return;
    devSignIn(id);
    router.push(AREA_ROOT[ROLE_AREA[p.role]]);
  };

  return (
    <main
      id="main"
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#eef1f6] p-0 sm:p-5 lg:p-8"
    >
      {/* Subtle outer right dot pattern accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-6 right-3 hidden grid-cols-3 gap-2 opacity-35 lg:grid"
      >
        {Array.from({ length: 18 }).map((_, i) => (
          <span key={i} className="size-1 rounded-full bg-[#191158]" />
        ))}
      </div>

      <section className="grid min-h-screen w-full overflow-hidden bg-[#eff2f6] sm:min-h-[620px] sm:max-w-[1080px] sm:rounded-[28px] sm:shadow-[0_28px_70px_-30px_rgba(25,17,88,0.28)] lg:grid-cols-[minmax(0,44%)_minmax(0,56%)]">
        {/* Left indigo editorial panel */}
        <aside className="relative hidden overflow-hidden bg-[#191158] lg:flex lg:rounded-r-[2.5rem]">
          <LoginIllustration />
        </aside>

        {/* Right cool-white neumorphic form panel */}
        <div className="flex flex-col items-center justify-center px-6 py-12 sm:px-12 lg:px-16">
          <div className="w-full max-w-[380px]">
            {/* Brand + Heading */}
            <div className="mb-8 flex flex-col items-center text-center">
              <Link href="/" aria-label={`${BRAND} home`} className="inline-flex items-center">
                <Image
                  src="/brand/logo.png"
                  alt={BRAND}
                  width={600}
                  height={198}
                  priority
                  className="h-14 w-auto sm:h-16"
                />
              </Link>
              <h1 className="mt-4 font-sans text-[1.65rem] font-medium tracking-tight text-[#191158]">
                Welcome Back !
              </h1>
              {env.dataSource === "mock" ? (
                <p className="mt-1.5 text-sm text-[#5d6682]">
                  Pick a role to explore with sample data.
                </p>
              ) : null}
            </div>

            {env.dataSource === "mock" ? (
              <div className="grid gap-4">
                <p className="border-warn/40 flex items-start gap-2 rounded-2xl border bg-[#fef5e4] px-3 py-2 text-xs text-[#6b4306]">
                  <FlaskConical className="mt-0.5 size-4 flex-none" aria-hidden="true" />
                  <span>
                    <strong>Development only.</strong> No password required. Real permissions are
                    enforced by the backend.
                  </span>
                </p>
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {PERSONAS.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => go(p.id)}
                        aria-current={user?.id === p.id ? "true" : undefined}
                        className="flex min-h-14 w-full items-center gap-2.5 rounded-2xl bg-[#f4f6fa] p-2.5 text-left shadow-[4px_4px_10px_rgba(163,177,198,0.38),-4px_-4px_10px_rgba(255,255,255,0.95)] transition-all hover:-translate-y-0.5 hover:bg-white"
                      >
                        <Avatar name={p.name} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-[#191158]">
                            {ROLE_LABEL[p.role]}
                          </span>
                          <span className="block truncate text-xs text-[#6b738c]">{p.name}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <form onSubmit={submit} className="grid gap-5" noValidate>
                <div className="grid gap-2">
                  <label
                    htmlFor="email"
                    className="pl-2 text-[0.72rem] font-semibold tracking-wider text-[#262b40] uppercase"
                  >
                    Email ID
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    required
                    placeholder="name@school.edu"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={NEU_INPUT}
                  />
                </div>

                <div className="grid gap-2">
                  <label
                    htmlFor="password"
                    className="pl-2 text-[0.72rem] font-semibold tracking-wider text-[#262b40] uppercase"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      placeholder="••••••••"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className={`${NEU_INPUT} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="absolute inset-y-0 right-1 grid w-11 place-items-center text-[#6b738c] transition-colors hover:text-[#191158]"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <div className="flex justify-end pt-0.5 pr-1">
                    <Link
                      href="/forgot-password"
                      className="text-[0.8rem] font-medium text-[#3b4780] transition-colors hover:text-[#191158] hover:underline"
                    >
                      Forgot Password ?
                    </Link>
                  </div>
                </div>

                {needsCode ? (
                  <div className="grid gap-2">
                    <label
                      htmlFor="code"
                      className="pl-2 text-[0.72rem] font-semibold tracking-wider text-[#262b40] uppercase"
                    >
                      {waiting ? "Code from the admin" : "Authenticator code"}
                    </label>
                    <input
                      id="code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      placeholder="6-digit code"
                      value={form.code}
                      onChange={(e) => setForm({ ...form, code: e.target.value })}
                      className={NEU_INPUT}
                    />
                    <p className="pl-2 text-xs text-[#6b738c]">
                      {waiting ?? "The 6-digit code from your authenticator app."}
                    </p>
                  </div>
                ) : null}

                {onTeamHost ? (
                  <label className="flex items-center gap-2 pl-2 text-sm text-[#39415c]">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="accent-[#191158]"
                    />
                    Remember this device for 30 days
                  </label>
                ) : null}

                {error ? (
                  <p
                    role="alert"
                    className="rounded-xl bg-red-50 px-3.5 py-2 text-center text-sm font-medium text-red-700"
                  >
                    {error}
                  </p>
                ) : null}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={busy || !form.email || !form.password}
                    className={NEU_BUTTON}
                  >
                    {busy ? "Logging in…" : "Log In"}
                  </button>
                </div>
              </form>
            )}

            <p className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[0.8rem] text-[#5c6582]">
              <Link
                href="/get-started"
                className="transition-colors hover:text-[#191158] hover:underline"
              >
                New school? Get started
              </Link>
              <Link href="/" className="transition-colors hover:text-[#191158] hover:underline">
                Back to the website
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
