import Link from "next/link";
import type { InputHTMLAttributes } from "react";
import { infoHref } from "@/lib/site";

const link = "text-accent-ink font-semibold underline";

/**
 * The notice and consent a person gives before sending their details (DPDP Act, sections 5 and 6):
 * what is collected, why, how to withdraw, where to complain. Never ticked in advance.
 */
export function ConsentNotice(props: InputHTMLAttributes<HTMLInputElement>) {
  const open = (slug: "privacy" | "terms" | "cookies", label: string) => (
    <Link href={infoHref(slug)} target="_blank" className={link}>
      {label}
    </Link>
  );
  return (
    <div className="text-muted grid gap-2 text-[0.8rem] leading-relaxed">
      <p>
        We collect the details you type here (such as your name, e-mail, mobile number, school,
        address, board and role) only to contact you about a demo or sign-up and to set up your
        school. You can withdraw your consent or ask us to erase the details at any time, and you
        may complain to the Data Protection Board of India. See the{" "}
        {open("privacy", "Privacy Policy")}, {open("terms", "Terms of Service")} and{" "}
        {open("cookies", "Cookie Policy")}.
      </p>
      <label className="text-ink flex items-start gap-2 font-medium">
        <input type="checkbox" className="mt-0.5 size-4 flex-none" required {...props} />
        <span>I am 18 or older and I agree to ZAQSA using my details for this purpose.</span>
      </label>
    </div>
  );
}
