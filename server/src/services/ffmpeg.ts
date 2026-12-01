import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { runSpawn } from "./process.js";
import { AppError } from "../utils/errors.js";
import { ClipCreateRequest } from "@clipforge/shared";

const probeDuration = async (filePath: string): Promise<number> => {
  const result = await runSpawn(
    env.ffprobePath,
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
    { timeoutMs: 20_000 }
  );
  const value = Number(result.stdout.trim());
  return Number.isFinite(value) ? value : 0;
};

export const validateOutputClip = async (filePath: string, expectedDuration: number): Promise<number> => {
  const stats = await fs.stat(filePath).catch(() => null);
  if (!stats || stats.size <= 0) {
    throw new AppError("empty_output", "Processed output is empty.", 500);
  }
  if (stats.size > env.maxOutputFileSizeBytes) {
    throw new AppError("output_too_large", "Output file exceeds configured size limit.", 413);
  }

  const duration = await probeDuration(filePath);
  if (duration <= 0.05) {
    throw new AppError("invalid_output", "Processed output could not be validated.", 500);
  }

  if (duration > expectedDuration + 2.0) {
    throw new AppError("output_duration_mismatch", "Output duration is outside expected range.", 500);
  }

  return stats.size;
};

export const trimClip = async (
  inputPath: string,
  outputDir: string,
  request: ClipCreateRequest,
  outputBaseName: string,
  onProgress: (line: string) => void
): Promise<string> => {
  const outputPath = path.join(outputDir, `${outputBaseName}.${request.format}`);
  const duration = Math.max(0.1, request.endTime - request.startTime);

  const args = ["-y", "-hide_banner", "-ss", `${request.startTime}`, "-i", inputPath, "-t", `${duration}`];

  if (!request.includeAudio) {
    args.push("-an");
  }

  if (request.mode === "fast") {
    args.push("-c", "copy");
  } else {
    if (request.format === "webm") {
      args.push("-c:v", "libvpx-vp9", "-deadline", "realtime", "-cpu-used", "8", "-crf", "32", "-b:v", "0");
      if (request.includeAudio) args.push("-c:a", "libopus", "-b:a", "128k");
    } else {
      args.push("-c:v", "libx264", "-preset", "ultrafast", "-crf", "23");
      if (request.includeAudio) args.push("-c:a", "aac", "-b:a", "160k");
    }
  }

  args.push(outputPath);

  await runSpawn(env.ffmpegPath, args, {
    timeoutMs: env.processTimeoutMs,
    onStderr: onProgress
  });

  return outputPath;
};
