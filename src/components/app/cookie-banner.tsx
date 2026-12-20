"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { infoHref } from "@/lib/site";

const KEY = "cookie-choice";
const CHANGED = "cookie-choice-changed";

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
};
const answered = () => {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
};

/**
 * The cookie pop-up on the public pages. Today only necessary cookies exist, so both choices leave
 * the site working the same; the answer is kept so nothing optional is ever added without asking.
 */
export function CookieBanner() {
  // The server renders nothing: whether a choice was made is only known in the browser.
  const done = useSyncExternalStore(subscribe, answered, () => true);
  if (done) return null;
  const choose = (value: "all" | "necessary") => {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      /* private mode: the pop-up returns next time */
    }
    window.dispatchEvent(new Event(CHANGED));
  };
  const button = "min-h-11 flex-1 rounded-xl px-4 text-sm font-bold transition-colors";
  return (
    <section
      aria-label="Cookies"
      className="border-line bg-surface text-ink fixed right-3 bottom-3 left-3 z-[200] rounded-2xl border p-4 shadow-[0_18px_50px_-18px_rgb(27_29_24/0.45)] sm:right-auto sm:max-w-sm"
    >
      <p className="font-sans text-base font-bold">We use cookies</p>
      <p className="text-muted mt-1 text-[0.85rem] leading-relaxed">
        We use necessary cookies to keep you signed in and remember your choices. We do not use
        advertising or tracking cookies.{" "}
        <Link href={infoHref("cookies")} className="text-accent-ink font-semibold underline">
          Cookie Policy
        </Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => choose("all")}
          className={`${button} bg-accent hover:bg-accent-ink text-white`}
        >
          Accept
        </button>
        <button
          type="button"
          onClick={() => choose("necessary")}
          className={`${button} border-accent text-accent-ink hover:bg-paper-2 border-2`}
        >
          Only necessary
        </button>
      </div>
    </section>
  );
}
