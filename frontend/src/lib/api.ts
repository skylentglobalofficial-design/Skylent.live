import axios from "axios";
import type { InternalAxiosRequestConfig } from "axios";

export const AUTH_TOKEN_KEY = "skylenteducation_access_token";
export const AUTH_USER_KEY = "skylenteducation_user";

export function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

/** Download a certificate PDF with auth (returns blob URL; caller should revoke). */
export async function downloadCertificatePdf(certificateId: string, filename?: string) {
  const base = resolveApiBase();
  const token = getAuthToken();
  const res = await fetch(`${base}/certificates/${certificateId}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.message || "Failed to download certificate");
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || `certificate-${certificateId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Keep URL briefly so download can start, then revoke
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return url;
}

export function saveAuthSession(token: string, user?: unknown) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  if (user) {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(normalizeUser(user)));
  }
}

/** Normalize API user (e.g. OPEN_STUDENT → open_student) for AuthContext. */
export function normalizeAuthUser<T = unknown>(user: T): T {
  return normalizeUser(user) as T;
}

export function clearAuthSession() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

export function toUiRole(role?: string) {
  switch (role) {
    case "SUPER_ADMIN":
      return "super_admin";
    case "ORG_ADMIN":
      return "admin";
    case "FACULTY":
      return "teacher";
    case "STUDENT":
      return "student";
    case "OPEN_STUDENT":
      return "open_student";
    case "PARENT":
      return "parent";
    default:
      return role;
  }
}

export function toApiRole(role?: string) {
  switch (role) {
    case "super_admin":
      return "SUPER_ADMIN";
    case "admin":
      return "ORG_ADMIN";
    case "teacher":
      return "FACULTY";
    case "student":
      return "STUDENT";
    case "open_student":
      return "OPEN_STUDENT";
    case "parent":
      return "PARENT";
    default:
      return role;
  }
}

/** Production should call same-origin /api (www.skylent.live/api) so CORS is not needed. */
export function resolveApiBase() {
  const raw = String(import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/$/, "");
  if (raw.includes("skylent-personal-lms.vercel.app")) {
    return "/api";
  }
  if (raw) return raw;
  if (import.meta.env.DEV) return "http://localhost:5001/api";
  return "/api";
}

export const api = axios.create({
  baseURL: resolveApiBase(),
});

api.interceptors.request.use((config) => {
  attachAuthHeader(config);
  rewriteLegacyFrontendRoute(config);
  return config;
});

api.interceptors.response.use((response) => {
  const payload = response.data;

  if (payload?.status === "success" && "data" in payload) {
    response.data = normalizeApiPayload(payload.data, response.config.url || "");
  }

  return response;
}, (error) => {
  if (
    error.response?.status === 401 &&
    getAuthToken() &&
    typeof window !== "undefined"
  ) {
    const requestPath = String(error.config?.url || "").split("?")[0];
    const isAuthRequest = [
      "/auth/login",
      "/auth/register-open",
      "/auth/google",
    ].some((path) => requestPath.endsWith(path));

    if (!isAuthRequest) {
      clearAuthSession();
      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }
  }

  return Promise.reject(error);
});

function attachAuthHeader(config: InternalAxiosRequestConfig) {
  const token = getAuthToken();
  if (!token) return;

  config.headers.Authorization = `Bearer ${token}`;
}

function rewriteLegacyFrontendRoute(config: InternalAxiosRequestConfig) {
  if (!config.url) return;

  const [rawPath, rawQuery = ""] = config.url.split("?");
  let path = rawPath;
  const params = new URLSearchParams(rawQuery);
  const role = params.get("role");

  if (role) {
    params.set("role", toApiRole(role) || role);
  }

  path = path
    .replace(/^\/users\/login$/, "/auth/login")
    .replace(/^\/users\/register$/, "/users")
    .replace(/^\/users\/update\/([^/]+)$/, "/users/$1")
    .replace(/^\/users\/delete\/([^/]+)$/, "/users/$1")
    .replace(/^\/academic-years\/create$/, "/academic-years")
    .replace(/^\/academic-years\/update\/([^/]+)$/, "/academic-years/$1")
    .replace(/^\/academic-years\/delete\/([^/]+)$/, "/academic-years/$1")
    .replace(/^\/classes\/create$/, "/batches")
    .replace(/^\/classes\/update\/([^/]+)$/, "/batches/$1")
    .replace(/^\/classes\/delete\/([^/]+)$/, "/batches/$1")
    // Class roster & detail → batches API
    .replace(/^\/classes\/([^/]+)\/students\/create$/, "/batches/$1/students/create")
    .replace(/^\/classes\/([^/]+)\/students\/([^/]+)$/, "/batches/$1/students/$2")
    .replace(/^\/classes\/([^/]+)\/students$/, "/batches/$1/students")
    .replace(/^\/classes\/([^/]+)$/, "/batches/$1")
    .replace(/^\/classes$/, "/batches")
    .replace(/^\/subjects\/create$/, "/subjects")
    .replace(/^\/subjects\/update\/([^/]+)$/, "/subjects/$1")
    .replace(/^\/subjects\/delete\/([^/]+)$/, "/subjects/$1");

  const query = params.toString();
  config.url = query ? `${path}?${query}` : path;
}

function normalizeApiPayload(payload: unknown, url: string) {
  const path = url.split("?")[0];

  if (
    path === "/auth/login" ||
    path === "/auth/register-open" ||
    path === "/auth/google"
  ) {
    const authPayload = payload as { token: string; user: unknown };
    return { ...authPayload, user: normalizeUser(authPayload.user) };
  }

  // Webinar payment responses include a session user — normalize role for AuthContext
  if (
    typeof path === "string" &&
    (path.includes("/webinars/payments/confirm-mock") ||
      path.includes("/webinars/payments/verify") ||
      path.includes("/webinars/payments/instamojo-verify")) &&
    payload &&
    typeof payload === "object" &&
    "user" in (payload as object)
  ) {
    const p = normalizeIds(payload) as Record<string, unknown>;
    return { ...p, user: normalizeUser(p.user) };
  }

  if (path === "/users/profile") {
    return { user: normalizeUser(payload) };
  }

  if (path === "/users") {
    if (Array.isArray(payload)) {
      return {
        users: payload.map(normalizeUser),
        pagination: paginationFor(payload.length),
      };
    }
    if (payload && typeof payload === "object" && Array.isArray((payload as any).users)) {
      const p = payload as { users: unknown[]; pagination?: Record<string, number> };
      return {
        users: p.users.map(normalizeUser),
        pagination: p.pagination || paginationFor(p.users.length),
      };
    }
  }

  if (path === "/academic-years" && Array.isArray(payload)) {
    return {
      years: payload.map(normalizeAcademicYear),
      pagination: paginationFor(payload.length),
    };
  }

  if (path === "/batches" && Array.isArray(payload)) {
    return {
      classes: payload.map(normalizeBatch),
      pagination: paginationFor(payload.length),
    };
  }

  if (path === "/subjects" && Array.isArray(payload)) {
    return {
      subjects: payload.map(normalizeSubject),
      pagination: paginationFor(payload.length),
    };
  }

  if (path === "/exams" && Array.isArray(payload)) {
    return payload.map(normalizeExam);
  }

  if (path.startsWith("/exams/") && payload && typeof payload === "object") {
    return normalizeExam(payload);
  }

  return normalizeIds(payload);
}

function paginationFor(total: number) {
  return {
    total,
    page: 1,
    pages: 1,
    limit: Math.max(total, 10),
  };
}

function normalizeIds(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeIds);
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  const record = value as Record<string, unknown>;
  const next: Record<string, unknown> = {};

  for (const [key, item] of Object.entries(record)) {
    next[key] = normalizeIds(item);
  }

  if (record.id && !record._id) {
    next._id = record.id;
  }

  return next;
}

function formatPersonNameLite(fullName: unknown) {
  const raw = String(fullName || "")
    .trim()
    .replace(/\s+/g, " ");
  if (!raw) return "";
  return raw
    .split(" ")
    .map((word) =>
      word
        .split("-")
        .map((part) => {
          if (!part) return part;
          if (part.includes("'")) {
            return part
              .split("'")
              .map((seg) =>
                seg
                  ? seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase()
                  : seg
              )
              .join("'");
          }
          return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
        })
        .join("-")
    )
    .join(" ");
}

function normalizeUser(user: unknown): unknown {
  if (!user || typeof user !== "object") return user;

  const normalized = normalizeIds(user) as Record<string, unknown>;
  normalized.role = toUiRole(normalized.role as string);

  if (typeof normalized.name === "string") {
    const pretty = formatPersonNameLite(normalized.name);
    if (pretty) normalized.name = pretty;
  }

  if (normalized.batch) {
    normalized.studentClass = normalizeBatch(normalized.batch);
  }

  return normalized;
}

function normalizeAcademicYear(year: unknown): unknown {
  if (!year || typeof year !== "object") return year;

  const normalized = normalizeIds(year) as Record<string, unknown>;
  normalized.fromYear = normalized.fromYear || normalized.fromDate;
  normalized.toYear = normalized.toYear || normalized.toDate;
  normalized.isCurrent = normalized.isCurrent ?? normalized.status === "ACTIVE";

  return normalized;
}

function normalizeBatch(batch: unknown): unknown {
  if (!batch || typeof batch !== "object") return batch;

  const normalized = normalizeIds(batch) as Record<string, unknown>;
  if (normalized.academicYear) {
    normalized.academicYear = normalizeAcademicYear(normalized.academicYear);
  }
  if (normalized.classTeacher) {
    normalized.classTeacher = normalizeUser(normalized.classTeacher);
  }
  normalized.studentCount =
    normalized.studentCount ||
    (normalized._count as { students?: number } | undefined)?.students ||
    0;
  normalized.students = normalized.students || [];

  return normalized;
}

function normalizeSubject(subject: unknown): unknown {
  if (!subject || typeof subject !== "object") return subject;

  const normalized = normalizeIds(subject) as Record<string, unknown>;
  normalized.teacher = normalized.teacher || [];

  return normalized;
}

function normalizeExam(exam: unknown): unknown {
  if (!exam || typeof exam !== "object") return exam;

  const normalized = normalizeIds(exam) as Record<string, unknown>;
  normalized.subject = normalizeSubject(normalized.subject);
  normalized.class = normalizeBatch(normalized.class || normalized.batch);
  normalized.teacher = normalizeUser(normalized.teacher || normalized.createdByUser);
  normalized.isActive = normalized.isActive ?? normalized.status === "PUBLISHED";

  return normalized;
}
