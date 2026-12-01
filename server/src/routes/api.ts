import { Router } from "express";
import { getToolingHealth } from "../services/tooling.js";
import { getVideoInfo } from "../services/ytdlp.js";
import { createClipSchema, urlSchema } from "./schemas.js";
import { jobManager } from "../jobs/job-manager.js";
import { AppError } from "../utils/errors.js";

export const apiRouter = Router();

apiRouter.get("/health", async (_req, res, next) => {
  try {
    const tools = await getToolingHealth();
    const ok = tools.ytDlp.available && tools.ffmpeg.available && tools.ffprobe.available;
    res.json({ ok, tools });
  } catch (error) {
    next(error);
  }
});

apiRouter.post("/video/info", async (req, res, next) => {
  try {
    const { url } = urlSchema.parse(req.body);
    const info = await getVideoInfo(url);
    res.json(info);
  } catch (error) {
    next(error);
  }
});

apiRouter.post("/clip/create", async (req, res, next) => {
  try {
    const body = createClipSchema.parse(req.body);
    if (body.endTime <= body.startTime) {
      throw new AppError("invalid_range", "End time must be after start time.", 400);
    }
    if (body.endTime - body.startTime < 0.1) {
      throw new AppError("clip_too_short", "Clip duration must be at least 0.1 seconds.", 400);
    }
    const status = await jobManager.createJob(body);
    res.status(202).json({ jobId: status.jobId, status: status.status });
  } catch (error) {
    next(error);
  }
});

apiRouter.get("/clip/status/:jobId", (req, res, next) => {
  try {
    res.json(jobManager.getStatus(req.params.jobId));
  } catch (error) {
    next(error);
  }
});

apiRouter.get("/clip/events/:jobId", (req, res, next) => {
  try {
    const { jobId } = req.params;
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const send = () => {
      const state = jobManager.getStatus(jobId);
      res.write(`data: ${JSON.stringify(state)}\n\n`);
    };

    send();
    const unsubscribe = jobManager.subscribe(jobId, (payload) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    });

    req.on("close", () => {
      unsubscribe();
      res.end();
    });
  } catch (error) {
    next(error);
  }
});

apiRouter.get("/clip/download/:jobId", (req, res, next) => {
  try {
    const file = jobManager.getDownloadFile(req.params.jobId);
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.on("finish", () => {
      void jobManager.cleanupAfterDownload(req.params.jobId);
    });
    res.download(file.path, file.name, (error) => {
      if (!error) return;
      if (res.headersSent) {
        res.destroy();
        return;
      }
      next(error);
    });
  } catch (error) {
    next(error);
  }
});

apiRouter.delete("/clip/job/:jobId", async (req, res, next) => {
  try {
    await jobManager.cancelJob(req.params.jobId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

apiRouter.get("/clip/recent", (_req, res) => {
  res.json(jobManager.listRecent());
});
