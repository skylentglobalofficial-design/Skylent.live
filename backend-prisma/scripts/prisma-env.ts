import dotenv from "dotenv";
import { spawn } from "node:child_process";
import path from "node:path";

type Target = "local" | "prod";

const target = process.argv[2] as Target | undefined;
const prismaArgs = process.argv.slice(3);

if (target !== "local" && target !== "prod") {
  printUsage();
  process.exit(1);
}

if (prismaArgs.length === 0) {
  printUsage();
  process.exit(1);
}

const root = process.cwd();

dotenv.config({ path: path.join(root, ".env"), override: true });

if (target === "local") {
  const localEnv = dotenv.config({ path: path.join(root, ".env.local"), override: true });
  if (localEnv.error) {
    console.error("Local Prisma commands require backend-prisma/.env.local for Docker Postgres.");
    process.exit(1);
  }
}

guardProductionCommand(target, prismaArgs);
assertDatabaseTarget(target, process.env.DATABASE_URL);
printTarget(target);

const prismaBin = path.join(
  root,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "prisma.cmd" : "prisma"
);

const child = spawn(
  `"${prismaBin}" ${prismaArgs.join(" ")}`,
  {
    cwd: root,
    stdio: "inherit",
    env: cleanEnv(process.env),
    shell: true,
  }
);

child.on("exit", (code) => {
  process.exit(code ?? 1);
});

child.on("error", (error) => {
  console.error(error);
  process.exit(1);
});

function guardProductionCommand(mode: Target, args: string[]) {
  if (mode !== "prod") return;

  const command = args.join(" ");
  const blocked = [
    "migrate dev",
    "migrate reset",
    "db push",
    "db seed",
  ];

  if (blocked.some((item) => command.startsWith(item))) {
    console.error(
      `Refusing to run "prisma ${command}" against production. Use "migrate deploy" for Neon.`
    );
    process.exit(1);
  }
}

function printTarget(mode: Target) {
  const parsed = parseDatabaseUrl(process.env.DATABASE_URL);
  console.log(
    `[prisma:${mode}] ${parsed.host || "unknown-host"}${parsed.database ? `/${parsed.database}` : ""}`
  );
}

function assertDatabaseTarget(mode: Target, value?: string) {
  if (!value) {
    console.error(`DATABASE_URL is required for ${mode} Prisma commands.`);
    process.exit(1);
  }

  let host: string;
  try {
    host = new URL(value).hostname.toLowerCase();
  } catch {
    console.error("DATABASE_URL must be a valid PostgreSQL URL.");
    process.exit(1);
  }

  const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(host);
  const isNeonHost = host === "neon.tech" || host.endsWith(".neon.tech");
  const valid = mode === "local" ? isLocalHost : isNeonHost;

  if (!valid) {
    const expected = mode === "local" ? "Docker Postgres on localhost" : "Neon Postgres";
    console.error(`Refusing ${mode} Prisma command: expected ${expected}, found ${host}.`);
    process.exit(1);
  }
}

function parseDatabaseUrl(value?: string) {
  if (!value) return {};
  try {
    const url = new URL(value);
    return {
      host: url.host,
      database: url.pathname.replace(/^\//, ""),
    };
  } catch {
    return {};
  }
}

function cleanEnv(env: NodeJS.ProcessEnv) {
  return Object.fromEntries(
    Object.entries(env).filter((entry): entry is [string, string] => {
      return typeof entry[1] === "string";
    })
  );
}

function printUsage() {
  console.log(`Usage:
  npm run prisma:local -- migrate dev --name your_change
  npm run prisma:local -- generate
  npm run prisma:local -- studio
  npm run prisma:prod -- migrate deploy`);
}
