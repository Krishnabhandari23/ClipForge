import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import path from "node:path";
import fs from "node:fs/promises";
import { env } from "./config/env.js";
import { apiRouter } from "./routes/api.js";
import { errorHandler } from "./middleware/error-handler.js";

export const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin is not allowed by CORS."));
    },
    methods: ["GET", "POST", "DELETE"]
  })
);
app.use(
  rateLimit({
    windowMs: 60_000,
    limit: env.requestRateLimitPerMinute,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) =>
      req.path === "/api/health" ||
      req.path === "/api/clip/recent" ||
      req.path.startsWith("/api/clip/events/") ||
      req.path.startsWith("/api/clip/status/") ||
      req.path.startsWith("/api/clip/download/")
  })
);
app.use(express.json({ limit: "200kb" }));
app.use(morgan("dev"));

app.use("/api", apiRouter);

app.get("/", (_req, res) => {
  res.json({ name: "ClipForge API", version: "1.0.0" });
});

app.use(errorHandler);

await fs.mkdir(path.resolve(env.tempRoot), { recursive: true });
