/** Product name: change it here and it updates everywhere. */
export const BRAND = "ZAQSA School";

export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/#about" },
  { label: "Modules", href: "/#features" },
  { label: "Who it's for", href: "/#roles" },
  { label: "Product tour", href: "/#showcase" },
  { label: "Help", href: "/info/help" },
] as const;

/** The plain information pages linked from the footer. Their text is in lib/data/info-pages.ts. */
export const INFO_TITLES = {
  guides: "Guides",
  faq: "FAQ",
  help: "Help centre",
  contact: "Contact",
  privacy: "Privacy Policy",
  terms: "Terms of Service",
  cookies: "Cookie Policy",
} as const;
export type InfoSlug = keyof typeof INFO_TITLES;
export const infoHref = (slug: InfoSlug) => `/info/${slug}`;

export const ROUTES = { signIn: "/sign-in", getStarted: "/get-started", demo: "/#demo" } as const;
