import dotenv from "dotenv";
import path from "node:path";

const root = process.cwd();

dotenv.config({ path: path.join(root, ".env") });

const isProduction =
  process.env.NODE_ENV === "production" ||
  process.env.VERCEL === "1";

if (!isProduction) {
  const localEnv = dotenv.config({
    path: path.join(root, ".env.local"),
    override: true,
  });

  if (localEnv.error) {
    throw new Error(
      "Local development requires backend-prisma/.env.local with the Docker Postgres connection."
    );
  }

  assertDatabaseHost("local", process.env.DATABASE_URL);
} else {
  assertDatabaseHost("production", process.env.DATABASE_URL);
}

function assertDatabaseHost(target: "local" | "production", value?: string) {
  if (!value) {
    throw new Error(`DATABASE_URL is required for ${target} runtime.`);
  }

  let host: string;
  try {
    host = new URL(value).hostname.toLowerCase();
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL URL.");
  }

  const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(host);
  const isNeonHost = host === "neon.tech" || host.endsWith(".neon.tech");

  if (target === "local" && !isLocalHost) {
    throw new Error(
      `Local development must use Docker Postgres on localhost, not ${host}. Copy .env.local.example to .env.local.`
    );
  }

  if (target === "production" && !isNeonHost) {
    throw new Error(
      `Production must use Neon Postgres, not ${host}. Check the production DATABASE_URL.`
    );
  }
}
