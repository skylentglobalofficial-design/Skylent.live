import "./load-env.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import routes from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./middleware/index.js";
import { apiRateLimiter } from "./lib/rate-limiter.js";
import { clientOrigins } from "./config/env.js";

const app = express();
const port = Number(process.env.PORT || 5001);

app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || clientOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/uploads", express.static(path.join(process.cwd(), "public", "uploads")));
app.use(apiRateLimiter);

if (process.env.STAGE === "development") {
  app.use(morgan("dev"));
}

app.use(routes);
app.use(notFoundHandler);
app.use(errorHandler);

if (process.env.VERCEL !== "1") {
  app.listen(port, () => {
    console.log(`SkylentEducation Prisma API running on port ${port}`);
  });
}

export default app;
