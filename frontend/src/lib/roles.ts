export function isAdminCapable(role?: string | null) {
  return role === "admin" || role === "super_admin";
}

export function isTeacherCapable(role?: string | null) {
  return role === "teacher" || isAdminCapable(role);
}

export function isOrganization(role?: string | null) {
  return role === "organization";
}

export function getHomeRouteForRole(role?: string | null) {
  if (isAdminCapable(role)) return "/admin";
  if (role === "teacher") return "/teacher";
  if (role === "organization") return "/organization";
  if (role === "student") return "/student";
  return "/access-denied";
}

export function getRoleDisplayName(role?: string | null) {
  if (role === "super_admin") return "Super Admin";
  if (role === "admin") return "Admin";
  if (role === "teacher") return "Teacher";
  if (role === "organization") return "Organization";
  if (role === "student") return "Student";
  return "Unknown role";
}
