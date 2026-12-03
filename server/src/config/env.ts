import path from "node:path";
import dotenv from "dotenv";

dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), "..", ".env"), override: false });

const rootTemp = path.resolve(process.cwd(), "..", "temp");

const toNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: toNumber(process.env.PORT, 8787),
  corsOrigins: (process.env.CORS_ORIGINS ?? process.env.CLIENT_ORIGIN ?? "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  ytDlpPath: process.env.YT_DLP_PATH ?? "yt-dlp",
  ffmpegPath: process.env.FFMPEG_PATH ?? "ffmpeg",
  ffprobePath: process.env.FFPROBE_PATH ?? "ffprobe",
  tempRoot: process.env.TEMP_ROOT ?? rootTemp,
  maxSourceDurationSeconds: toNumber(process.env.MAX_SOURCE_DURATION_SECONDS, 0),
  maxClipDurationSeconds: toNumber(process.env.MAX_CLIP_DURATION_SECONDS, 7200),
  maxConcurrentJobs: toNumber(process.env.MAX_CONCURRENT_JOBS, 2),
  requestRateLimitPerMinute: toNumber(process.env.REQUEST_RATE_LIMIT_PER_MINUTE, 90),
  jobExpirationMinutes: toNumber(process.env.JOB_EXPIRATION_MINUTES, 20),
  jobCleanupIntervalSeconds: toNumber(process.env.JOB_CLEANUP_INTERVAL_SECONDS, 30),
  processTimeoutMs: toNumber(process.env.PROCESS_TIMEOUT_MS, 1000 * 60 * 20),
  maxOutputFileSizeBytes: toNumber(process.env.MAX_OUTPUT_FILE_SIZE_BYTES, 1024 * 1024 * 1024)
};
