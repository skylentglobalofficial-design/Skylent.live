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
