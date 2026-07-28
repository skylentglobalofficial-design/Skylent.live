/** Normalize API or UI role strings for comparisons. */
function normalizeRole(role?: string | null) {
  return String(role || "")
    .trim()
    .toLowerCase();
}

export function isAdminCapable(role?: string | null) {
  const r = normalizeRole(role);
  return r === "admin" || r === "super_admin" || r === "org_admin";
}

export function isTeacherCapable(role?: string | null) {
  const r = normalizeRole(role);
  return r === "teacher" || r === "faculty" || isAdminCapable(role);
}

export function isOrganization(role?: string | null) {
  return normalizeRole(role) === "organization";
}

/**
 * Post-login / portal home. All authenticated roles use /dashboard;
 * role-specific UI is chosen inside Dashboard + sidebar.
 */
export function getHomeRouteForRole(role?: string | null) {
  const r = normalizeRole(role);

  if (
    r === "super_admin" ||
    r === "admin" ||
    r === "org_admin" ||
    r === "teacher" ||
    r === "faculty" ||
    r === "student" ||
    r === "open_student" ||
    r === "parent" ||
    r === "organization"
  ) {
    return "/dashboard";
  }

  // guest / unknown — send to sign-in instead of a missing route
  return "/login";
}

export function getRoleDisplayName(role?: string | null) {
  const r = normalizeRole(role);
  if (r === "super_admin") return "Super Admin";
  if (r === "admin" || r === "org_admin") return "Admin";
  if (r === "teacher" || r === "faculty") return "Teacher";
  if (r === "organization") return "Organization";
  if (r === "student") return "Student";
  if (r === "open_student") return "Open learner";
  if (r === "parent") return "Parent";
  return "Unknown role";
}
