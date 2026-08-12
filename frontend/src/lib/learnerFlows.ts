/**
 * Open-learner entry flows — keep destinations separate so webinar, program,
 * and direct login do not mix entitlements.
 *
 * 1) Direct sign-in / register  → /dashboard (shows only paid items)
 * 2) Webinar checkout (₹99)    → /lms/webinars (paid webinars unlock)
 * 3) Program checkout          → /lms/programs (paid programs unlock)
 */

export const LEARNER_ROUTES = {
  dashboard: "/dashboard",
  webinars: "/lms/webinars",
  programs: "/lms/programs",
  login: "/login",
  register: "/register-open",
} as const;

/** Safe in-app redirect from ?redirect= query (no open redirects). */
export function safeInternalRedirect(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

export function isOpenLearnerRole(role?: string | null) {
  const r = String(role || "").toLowerCase();
  return r === "open_student";
}

export function webinarPaidStatuses() {
  return new Set(["PAID", "ATTENDED", "CREDITS_UNLOCKED"]);
}

export function isPaidWebinarStatus(status?: string | null) {
  return webinarPaidStatuses().has(String(status || "").toUpperCase());
}

/**
 * Where to send a learner after successful auth.
 * Prefer explicit redirect (program purchase return URL, etc.).
 */
export function openLearnerPostAuthPath(redirect?: string | null) {
  return safeInternalRedirect(redirect) || LEARNER_ROUTES.dashboard;
}

/** After webinar payment — always webinars library, not programs. */
export function afterWebinarPaymentPath() {
  return LEARNER_ROUTES.webinars;
}

/** After program purchase — always programs library, not webinars. */
export function afterProgramPurchasePath() {
  return LEARNER_ROUTES.programs;
}

/** Build login URL that returns to a program purchase. */
export function loginForProgramPurchase(slug: string, planName?: string) {
  const returnPath = `/courses/${slug}?purchase=1${
    planName ? `&plan=${encodeURIComponent(planName)}` : ""
  }`;
  return `${LEARNER_ROUTES.login}?redirect=${encodeURIComponent(returnPath)}`;
}

/** Public marketing paths signed-in learners may still browse. */
export function isPublicBrowsePath(pathname: string) {
  if (pathname === "/" || pathname === "") return true;
  if (pathname === "/programs" || pathname.startsWith("/programs/")) return true;
  if (pathname.startsWith("/courses/")) return true;
  if (pathname === "/webinars" || pathname.startsWith("/webinars/")) return true;
  if (pathname === "/webinar" || pathname.startsWith("/webinar/")) return true;
  if (pathname === "/workshops" || pathname.startsWith("/workshops/")) return true;
  if (pathname === "/blogs" || pathname.startsWith("/blogs/")) return true;
  if (pathname === "/about" || pathname === "/contact") return true;
  if (pathname === "/privacy" || pathname === "/terms" || pathname === "/refunds") return true;
  return false;
}
