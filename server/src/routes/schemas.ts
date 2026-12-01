import { z } from "zod";
import { parseYouTubeVideoId } from "../utils/youtube.js";

export const urlSchema = z.object({
  url: z.string().url().refine((value) => parseYouTubeVideoId(value) !== null, "Only valid YouTube URLs are supported.")
});

export const createClipSchema = z.object({
  url: z.string().url().refine((value) => parseYouTubeVideoId(value) !== null, "Only valid YouTube URLs are supported."),
  startTime: z.number().min(0),
  endTime: z.number().min(0),
  quality: z.string().min(1),
  format: z.enum(["mp4", "mkv", "webm"]),
  mode: z.enum(["fast", "precise"]),
  includeAudio: z.boolean().default(true),
  authorized: z.literal(true, {
    errorMap: () => ({ message: "Authorization confirmation is required." })
  })
});
