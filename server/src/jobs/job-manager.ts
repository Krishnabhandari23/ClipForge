import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { EventEmitter } from "node:events";
import { nanoid } from "nanoid";
import { ClipCreateRequest, JobStatusResponse } from "@clipforge/shared";
import { env } from "../config/env.js";
import { JobContext } from "../types/job.js";
import { AppError } from "../utils/errors.js";
import { getVideoInfo, qualityToFormatSelector } from "../services/ytdlp.js";
import { runSpawn } from "../services/process.js";
import { trimClip, validateOutputClip } from "../services/ffmpeg.js";
import { parseYouTubeVideoId } from "../utils/youtube.js";

type JobEventName = `job:${string}`;

const STAGE_MESSAGES: Record<JobContext["stage"], string> = {
  queued: "Queued for processing",
  "validating-url": "Validating URL",
  "fetching-video-information": "Fetching video information",
  "preparing-media": "Preparing media",
  "downloading-source-streams": "Downloading source streams",
  "merging-streams": "Merging streams",
  "trimming-video": "Trimming video",
  "processing-output": "Processing output",
  "validating-final-file": "Validating final file",
  "ready-to-download": "Ready to download",
  failed: "Failed",
  cancelled: "Cancelled"
};

const updateJob = (
  job: JobContext,
  patch: Partial<Pick<JobContext, "status" | "stage" | "progressPercent" | "message" | "error">>
) => {
  Object.assign(job, patch);
  job.updatedAt = new Date();
};

export class JobManager {
  private readonly jobs = new Map<string, JobContext>();
  private readonly queue: string[] = [];
  private activeJobs = 0;
  private readonly events = new EventEmitter();

  constructor() {
    setInterval(() => {
      void this.cleanupExpiredJobs();
    }, env.jobCleanupIntervalSeconds * 1000).unref();
  }

  public subscribe(jobId: string, handler: (payload: JobStatusResponse) => void): () => void {
    const eventName: JobEventName = `job:${jobId}`;
    this.events.on(eventName, handler);
    return () => this.events.off(eventName, handler);
  }

  private emit(job: JobContext): void {
    const eventName: JobEventName = `job:${job.id}`;
    this.events.emit(eventName, this.toResponse(job));
  }

  private toResponse(job: JobContext): JobStatusResponse {
    return {
      jobId: job.id,
      status: job.status,
      stage: job.stage,
      progressPercent: job.progressPercent,
      message: job.message,
      error: job.error,
      canDownload: job.status === "completed" && Boolean(job.outputFilePath),
      outputFileName: job.outputFileName,
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
      meta: job.meta
    };
  }

  public getStatus(jobId: string): JobStatusResponse {
    const job = this.jobs.get(jobId);
    if (!job) throw new AppError("job_not_found", "Job not found.", 404);
    return this.toResponse(job);
  }

  public listRecent(limit = 10): JobStatusResponse[] {
    return [...this.jobs.values()]
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, limit)
      .map((job) => this.toResponse(job));
  }

  public async createJob(request: ClipCreateRequest): Promise<JobStatusResponse> {
    const videoId = parseYouTubeVideoId(request.url);
    if (!videoId) throw new AppError("invalid_youtube_url", "Please provide a valid YouTube URL.", 400);
    if (!request.authorized) {
      throw new AppError(
        "authorization_required",
        "You must confirm that you are authorized to download and process this video.",
        400
      );
    }

    const id = nanoid(12);
    const tempDir = path.join(env.tempRoot, id);
    await fs.mkdir(tempDir, { recursive: true });

    const now = new Date();
    const job: JobContext = {
      id,
      request,
      status: "queued",
      stage: "queued",
      progressPercent: null,
      message: STAGE_MESSAGES.queued,
      createdAt: now,
      updatedAt: now,
      tempDir,
      meta: {
        quality: request.quality,
        format: request.format,
        startTime: request.startTime,
        endTime: request.endTime
      }
    };

    this.jobs.set(id, job);
    this.queue.push(id);
    this.emit(job);
    void this.processQueue();
    return this.toResponse(job);
  }

  public async cancelJob(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) throw new AppError("job_not_found", "Job not found.", 404);
    if (job.status === "completed" || job.status === "failed" || job.status === "cancelled") return;
    job.process?.kill("SIGKILL");
    updateJob(job, { status: "cancelled", stage: "cancelled", message: STAGE_MESSAGES.cancelled });
    this.emit(job);
    await this.cleanupJobFiles(job);
  }

  public getDownloadFile(jobId: string): { path: string; name: string } {
    const job = this.jobs.get(jobId);
    if (!job) throw new AppError("job_not_found", "Job not found.", 404);
    if (job.status !== "completed" || !job.outputFilePath || !job.outputFileName) {
      throw new AppError("job_not_ready", "Clip is not ready to download yet.", 409);
    }
    if (!fsSync.existsSync(job.outputFilePath)) {
      throw new AppError("output_missing", "Processed file is no longer available.", 410);
    }
    return { path: job.outputFilePath, name: job.outputFileName };
  }

  private async processQueue(): Promise<void> {
    if (this.activeJobs >= env.maxConcurrentJobs) return;
    const nextId = this.queue.shift();
    if (!nextId) return;
    const job = this.jobs.get(nextId);
    if (!job || job.status === "cancelled") return;
    this.activeJobs += 1;
    void this.runJob(job).finally(() => {
      this.activeJobs -= 1;
      void this.processQueue();
    });
  }

  private async runJob(job: JobContext): Promise<void> {
    try {
      updateJob(job, {
        status: "processing",
        stage: "validating-url",
        progressPercent: null,
        message: STAGE_MESSAGES["validating-url"]
      });
      this.emit(job);

      const info = await getVideoInfo(job.request.url);
      if (env.maxSourceDurationSeconds > 0 && info.duration > env.maxSourceDurationSeconds) {
        throw new AppError(
          "source_too_long",
          `Source video is too long. Maximum supported duration is ${env.maxSourceDurationSeconds} seconds.`,
          413
        );
      }
      if (job.request.endTime - job.request.startTime > env.maxClipDurationSeconds) {
        throw new AppError(
          "clip_too_long",
          `Selected clip is too long. Maximum is ${env.maxClipDurationSeconds} seconds.`,
          413
        );
      }
      if (job.request.startTime >= info.duration || job.request.endTime > info.duration) {
        throw new AppError("invalid_range", "Selected timestamps exceed the source video duration.", 400);
      }
      job.meta = { ...job.meta, title: info.title };

      updateJob(job, {
        stage: "fetching-video-information",
        message: STAGE_MESSAGES["fetching-video-information"]
      });
      this.emit(job);

      updateJob(job, {
        stage: "preparing-media",
        message: STAGE_MESSAGES["preparing-media"]
      });
      this.emit(job);

      const source = await this.downloadSource(job, info.duration);
      job.sourceFilePath = source.path;

      updateJob(job, {
        stage: "trimming-video",
        progressPercent: null,
        message: STAGE_MESSAGES["trimming-video"]
      });
      this.emit(job);

      const safeName = `${(info.title || "clip").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 60)}_${job.id}`;
      const trimRequest = source.sourceOffsetSeconds > 0
        ? {
            ...job.request,
            startTime: job.request.startTime - source.sourceOffsetSeconds,
            endTime: job.request.endTime - source.sourceOffsetSeconds
          }
        : job.request;
      const outputPath = await trimClip(source.path, job.tempDir, trimRequest, safeName, () => {
        updateJob(job, {
          stage: "processing-output",
          message: STAGE_MESSAGES["processing-output"]
        });
        this.emit(job);
      });

      updateJob(job, {
        stage: "validating-final-file",
        message: STAGE_MESSAGES["validating-final-file"]
      });
      this.emit(job);

      const fileSize = await validateOutputClip(outputPath, job.request.endTime - job.request.startTime);

      job.outputFilePath = outputPath;
      job.outputFileName = path.basename(outputPath);
      job.sizeBytes = fileSize;

      updateJob(job, {
        status: "completed",
        stage: "ready-to-download",
        progressPercent: 100,
        message: STAGE_MESSAGES["ready-to-download"]
      });
      this.emit(job);
    } catch (error) {
      if (job.status === "cancelled") return;
      const appError =
        error instanceof AppError
          ? error
          : new AppError(
              "processing_failed",
              "Unable to process this video. It may be unavailable or the selected quality may not be supported.",
              500
            );
      updateJob(job, {
        status: "failed",
        stage: "failed",
        message: STAGE_MESSAGES.failed,
        error: appError.message
      });
      this.emit(job);
      await this.cleanupJobFiles(job, false);
    }
  }

  private async downloadSource(
    job: JobContext,
    sourceDurationSeconds: number
  ): Promise<{ path: string; sourceOffsetSeconds: number }> {
    updateJob(job, {
      stage: "downloading-source-streams",
      progressPercent: 0,
      message: STAGE_MESSAGES["downloading-source-streams"]
    });
    this.emit(job);

    const formatSelector = qualityToFormatSelector(job.request.quality);
    const outputTemplate = path.join(job.tempDir, "source.%(ext)s");
    const sectionStart = Math.max(0, job.request.startTime - 2);
    const sectionEnd = Math.min(sourceDurationSeconds, job.request.endTime + 2);
    const sectionExpr = `*${sectionStart.toFixed(3)}-${sectionEnd.toFixed(3)}`;
    const shouldDownloadSection = sectionEnd - sectionStart < sourceDurationSeconds * 0.9;
    const attempts: Array<{ format: string; section: boolean; message: string }> = [
      {
        format: formatSelector,
        section: shouldDownloadSection,
        message: shouldDownloadSection ? "Downloading only the selected source section" : "Downloading source streams"
      }
    ];
    if (shouldDownloadSection) {
      attempts.push({
        format: formatSelector,
        section: false,
        message: "Section download unavailable; retrying with the complete source"
      });
    }
    attempts.push({
      format: "bestvideo+bestaudio/best",
      section: shouldDownloadSection,
      message: "Retrying with the best available quality"
    });
    if (shouldDownloadSection) {
      attempts.push({
        format: "bestvideo+bestaudio/best",
        section: false,
        message: "Retrying best available quality with the complete source"
      });
    }

    let lastError: unknown;
    for (const [index, attempt] of attempts.entries()) {
      const attemptDir = path.join(job.tempDir, `download-${index + 1}`);
      await fs.mkdir(attemptDir, { recursive: true });
      const outputTemplate = path.join(attemptDir, "source.%(ext)s");
      const args = [
        "--no-playlist",
        "--newline",
        "--no-warnings",
        "--retries",
        "5",
        "--fragment-retries",
        "5",
        "--extractor-retries",
        "3",
        "--concurrent-fragments",
        "8",
        "--socket-timeout",
        "15",
        "--no-part",
        "--no-continue",
        "--ignore-config",
        "--format",
        attempt.format,
        "--merge-output-format",
        "mp4",
        "-o",
        outputTemplate
      ];
      if (attempt.section) {
        args.push("--download-sections", sectionExpr);
      }
      args.push(job.request.url);

      updateJob(job, {
        stage: "downloading-source-streams",
        progressPercent: null,
        message: attempt.message
      });
      this.emit(job);

      try {
        await runSpawn(env.ytDlpPath, args, {
          timeoutMs: env.processTimeoutMs,
          signalProcess: (process) => {
            job.process = process;
          },
          onStdout: (line) => {
            const match = line.match(/\[download\]\s+(\d+(?:\.\d+)?)%/i);
            if (match) {
              updateJob(job, {
                progressPercent: Number(match[1]),
                message: attempt.message
              });
              this.emit(job);
            }
          }
        });

        const files = await fs.readdir(attemptDir);
        const sourceFileName = files.find((item) => item.startsWith("source.") && !item.endsWith(".part"));
        if (!sourceFileName) {
          throw new AppError("download_missing", "Downloaded source file was not created.", 500);
        }
        updateJob(job, { stage: "merging-streams", message: STAGE_MESSAGES["merging-streams"] });
        this.emit(job);
        return {
          path: path.join(attemptDir, sourceFileName),
          sourceOffsetSeconds: attempt.section ? sectionStart : 0
        };
      } catch (error) {
        lastError = error;
        if (!(error instanceof AppError) || error.code !== "process_failed") {
          throw error;
        }
        await fs.rm(attemptDir, { recursive: true, force: true });
      }
    }

    throw lastError instanceof AppError
      ? lastError
      : new AppError("download_failed", "Unable to download the selected video section.", 502);
  }

  public async cleanupAfterDownload(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) return;
    setTimeout(() => {
      void this.cleanupJobFiles(job).then(() => {
      if (job.status === "completed") {
        job.status = "expired";
        job.stage = "ready-to-download";
        job.message = "Download expired. Create the clip again.";
        job.updatedAt = new Date();
        this.emit(job);
      }
      });
    }, Math.min(env.jobExpirationMinutes, 5) * 60_000).unref();
  }

  private async cleanupExpiredJobs(): Promise<void> {
    const expiryMs = env.jobExpirationMinutes * 60_000;
    const now = Date.now();
    for (const job of this.jobs.values()) {
      if (now - job.updatedAt.getTime() < expiryMs) continue;
      if (job.status === "processing" || job.status === "queued") continue;
      await this.cleanupJobFiles(job);
      job.status = "expired";
      job.outputFilePath = undefined;
      job.outputFileName = undefined;
      job.updatedAt = new Date();
      this.emit(job);
    }
  }

  private async cleanupJobFiles(job: JobContext, clearOutput = true): Promise<void> {
    if (clearOutput) {
      job.outputFilePath = undefined;
      job.outputFileName = undefined;
    }
    await fs.rm(job.tempDir, { recursive: true, force: true });
  }
}

export const jobManager = new JobManager();
