"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { LifeBuoy, Mail, Menu, X } from "@/components/ui/icons";
import { infoHref, NAV_LINKS, ROUTES } from "@/lib/site";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";

/** Thin ink strip above the header: help and contact on the left, the demo button on the right. */
function TopBar() {
  return (
    <div className="bg-ink text-[0.82rem] text-white">
      <div className="mx-auto flex h-10 w-full max-w-[1200px] items-center justify-between gap-4 px-6">
        <div className="flex items-center gap-5">
          <Link
            href={infoHref("contact")}
            className="inline-flex items-center gap-1.5 hover:underline"
          >
            <Mail className="size-3.5" aria-hidden="true" /> Contact us
          </Link>
          <Link
            href={infoHref("help")}
            className="hidden items-center gap-1.5 hover:underline sm:inline-flex"
          >
            <LifeBuoy className="size-3.5" aria-hidden="true" /> Help centre
          </Link>
        </div>
        <Link
          href={ROUTES.demo}
          className="bg-accent text-white rounded-full px-3.5 py-1 text-[0.8rem] font-bold transition-colors hover:bg-accent-ink"
        >
          Book a Demo
        </Link>
      </div>
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <>
      <TopBar />
      <header className="border-line bg-surface/95 sticky top-0 z-50 border-b backdrop-blur">
        <div className="mx-auto flex h-[72px] w-full max-w-[1200px] items-center justify-between gap-6 px-6">
          <BrandLogo imgClassName="h-12 sm:h-12" />

          <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((link) => {
              const active = link.href === "/" && pathname === "/";
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "hover:text-ink text-ink-2 relative py-2 text-[0.95rem] font-medium transition-colors",
                    "after:bg-accent after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:transition-transform hover:after:scale-x-100",
                    active && "text-ink font-semibold after:scale-x-100",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link
              href={ROUTES.signIn}
              className="border-ink text-ink hover:bg-ink rounded-full border px-5 py-2 text-sm font-semibold transition-colors hover:text-white"
            >
              Sign in
            </Link>
          </div>

          <Dialog.Root>
            <Dialog.Trigger asChild>
              <button
                type="button"
                className="border-ink text-ink inline-flex min-h-11 items-center gap-2.5 rounded-full border px-4 text-sm font-semibold lg:hidden"
              >
                Menu <Menu className="size-4" aria-hidden="true" />
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="bg-ink/30 fixed inset-0 z-40 lg:hidden" />
              <Dialog.Content
                aria-describedby={undefined}
                className="border-line bg-surface fixed inset-x-0 top-0 z-50 max-h-screen overflow-y-auto border-b px-6 pt-4 pb-6 shadow-xl lg:hidden"
              >
                <Dialog.Title className="sr-only">Site navigation</Dialog.Title>
                <div className="flex h-14 items-center justify-between">
                  <BrandLogo imgClassName="h-11 sm:h-11" />
                  <Dialog.Close className="border-ink text-ink inline-flex min-h-11 items-center gap-2.5 rounded-full border px-4 text-sm font-semibold">
                    Close <X className="size-4" aria-hidden="true" />
                  </Dialog.Close>
                </div>
                <ul className="mt-2">
                  {NAV_LINKS.map((link) => (
                    <li key={link.href}>
                      <Dialog.Close asChild>
                        <Link
                          href={link.href}
                          className="text-ink border-line block border-b py-3.5 text-[1.05rem]"
                        >
                          {link.label}
                        </Link>
                      </Dialog.Close>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 grid gap-3">
                  <Dialog.Close asChild>
                    <Link
                      href={ROUTES.demo}
                      className="bg-ink rounded-full py-3 text-center font-semibold text-white"
                    >
                      Book a Demo
                    </Link>
                  </Dialog.Close>
                  <Dialog.Close asChild>
                    <Link
                      href={ROUTES.signIn}
                      className="border-ink text-ink rounded-full border py-3 text-center font-semibold"
                    >
                      Sign in
                    </Link>
                  </Dialog.Close>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </header>
    </>
  );
}
