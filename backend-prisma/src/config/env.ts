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

export const clientOrigins =
  getCsvEnv("CLIENT_URLS") ??
  getCsvEnv("CLIENT_URL") ?? ["http://localhost:3001"];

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
