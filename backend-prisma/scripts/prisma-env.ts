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
  dotenv.config({ path: path.join(root, ".env.local"), override: true });
}

guardProductionCommand(target, prismaArgs);
printTarget(target);

const prismaBin = path.join(
  root,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "prisma.cmd" : "prisma"
);

const command = process.platform === "win32" ? "cmd.exe" : prismaBin;
const commandArgs =
  process.platform === "win32"
    ? ["/d", "/s", "/c", prismaBin, ...prismaArgs]
    : prismaArgs;

const child = spawn(command, commandArgs, {
  cwd: root,
  stdio: "inherit",
  env: cleanEnv(process.env),
});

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
