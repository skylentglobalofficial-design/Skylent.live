function getRequiredEnv(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export const jwtSecret = getRequiredEnv("JWT_SECRET");

function getCsvEnv(name: string) {
  return process.env[name]
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

const configuredOrigins =
  getCsvEnv("CLIENT_URLS") ??
  getCsvEnv("CLIENT_URL") ?? ["http://localhost:3001"];

const productionAppOrigins = [
  process.env.PUBLIC_APP_URL?.trim(),
  "https://www.skylent.live",
  "https://skylent.live",
].filter((value): value is string => Boolean(value));

export const clientOrigins = Array.from(
  new Set([...configuredOrigins, ...productionAppOrigins])
);

/** API origin used for learner media URLs (never the frontend host). */
export function publicApiOrigin() {
  const raw =
    process.env.PUBLIC_API_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : "");
  if (!raw) return "";
  return raw.replace(/\/$/, "").replace(/\/api$/i, "");
}

function getPositiveIntEnv(name: string, fallback: number) {
  const rawValue = process.env[name]?.trim();

  if (!rawValue) {
    return fallback;
  }

  const value = Number(rawValue);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Environment variable ${name} must be a positive integer`);
  }

  return value;
}

export const port = getPositiveIntEnv("PORT", 5001);
export const apiRateLimitMax = getPositiveIntEnv("API_RATE_LIMIT_MAX", 300);
export const authRateLimitMax = getPositiveIntEnv("AUTH_RATE_LIMIT_MAX", 20);
export const importRateLimitMax = getPositiveIntEnv("IMPORT_RATE_LIMIT_MAX", 20);
export const tenantCacheTtlSeconds = getPositiveIntEnv("TENANT_CACHE_TTL_SECONDS", 300);
