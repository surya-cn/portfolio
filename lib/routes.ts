/**
 * Site route map (single source of truth for URLs).
 *
 * The interactive "fun" site (3D world + classic ReflexOS portfolio) lives under /fun.
 * The root (/) is reserved for the production portfolio. Old URLs are 307-redirected in
 * next.config.js. The privacy policy and admin console intentionally stay at their
 * original root URLs because they are referenced from outside the site.
 */

export const FUN_BASE = "/fun";

/** Builds a path inside the fun site: fun("/world") -> "/fun/world", fun() -> "/fun". */
export function fun(path: string = "/"): string {
  if (path === "/" || path === "") return FUN_BASE;
  return `${FUN_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Production portfolio (root of the domain) */
export const SITE_ROUTES = {
  home: "/",
  about: "/about",
  projects: "/projects",
  contact: "/contact",
} as const;

/**
 * One stable resume link for every page, the terminal and the 3D world. It redirects to the
 * current resume file, which is changed from the private admin page (/sys-override/login).
 */
export const RESUME_ROUTE = "/resume";

export const SITE_NAV = [
  { href: SITE_ROUTES.home, label: "Home" },
  { href: SITE_ROUTES.about, label: "About" },
  { href: SITE_ROUTES.projects, label: "Projects" },
  { href: SITE_ROUTES.contact, label: "Contact" },
] as const;

export const ROUTES = {
  home: "/",
  gate: fun(),
  world: fun("/world"),
  classic: fun("/classic"),
  classicAbout: fun("/classic/about"),
  classicProducts: fun("/classic/products"),
  classicContact: fun("/classic/contact"),
  about: fun("/about"),
  products: fun("/products"),
  contact: fun("/contact"),
  // Fixed external-facing URLs (do not move)
  privacy: "/classic/privacy",
  adminLogin: "/sys-override/login",
} as const;

/**
 * Path relative to the fun site: "/fun/world" -> "/world", "/fun" -> "/".
 * Returns null for paths outside /fun (e.g. "/", "/classic/privacy", "/sys-override/...").
 */
export function funSubpath(pathname: string | null | undefined): string | null {
  if (!pathname) return null;
  if (pathname === FUN_BASE) return "/";
  if (pathname.startsWith(`${FUN_BASE}/`)) return pathname.slice(FUN_BASE.length);
  return null;
}
