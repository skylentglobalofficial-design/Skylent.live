import dotenv from "dotenv";
import path from "node:path";

const root = process.cwd();

dotenv.config({ path: path.join(root, ".env") });

if (process.env.NODE_ENV !== "production" && process.env.VERCEL !== "1") {
  dotenv.config({
    path: path.join(root, ".env.local"),
    override: true,
  });
}
