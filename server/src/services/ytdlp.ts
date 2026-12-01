import { env } from "../config/env.js";
import { runSpawn } from "./process.js";
import { AppError } from "../utils/errors.js";
import { parseYouTubeVideoId } from "../utils/youtube.js";
import { VideoFormatInfo, VideoInfoResponse } from "@clipforge/shared";

interface YtDlpJson {
  id: string;
  title: string;
  thumbnail?: string;
  duration?: number;
  fps?: number;
  formats?: Array<{
    format_id?: string;
    ext?: string;
    resolution?: string;
    width?: number;
    height?: number;
    fps?: number;
    vcodec?: string;
    acodec?: string;
    filesize?: number;
  }>;
}

const qualityRank = [2160, 1440, 1080, 720, 480, 360];

export const getVideoInfo = async (url: string): Promise<VideoInfoResponse> => {
  const videoId = parseYouTubeVideoId(url);
  if (!videoId) {
    throw new AppError("invalid_youtube_url", "Please provide a valid YouTube URL.", 400);
  }

  const result = await runSpawn(env.ytDlpPath, ["-J", "--no-warnings", "--skip-download", url], {
    timeoutMs: env.processTimeoutMs
  });

  let json: YtDlpJson;
  try {
    json = JSON.parse(result.stdout);
  } catch {
    throw new AppError("metadata_parse_error", "Unable to parse video metadata.", 502);
  }

  const formats: VideoFormatInfo[] = (json.formats ?? [])
    .filter((format) => format.format_id)
    .map((format) => ({
      id: format.format_id!,
      ext: format.ext ?? null,
      resolution: format.resolution ?? null,
      width: format.width ?? null,
      height: format.height ?? null,
      fps: format.fps ?? null,
      vcodec: format.vcodec ?? null,
      acodec: format.acodec ?? null,
      filesize: format.filesize ?? null,
      hasVideo: format.vcodec !== "none",
      hasAudio: format.acodec !== "none"
    }));

  const availableHeights = Array.from(
    new Set(formats.map((f) => f.height).filter((value): value is number => typeof value === "number"))
  ).sort((a, b) => b - a);

  const availableQualities = ["best", ...qualityRank.filter((h) => availableHeights.includes(h)).map((h) => `${h}p`)];
  availableQualities.push("source");

  if (!json.duration || json.duration <= 0) {
    throw new AppError("duration_unavailable", "Could not read source duration.", 422);
  }

  return {
    title: json.title ?? "Untitled video",
    videoId: json.id ?? videoId,
    thumbnail: json.thumbnail ?? null,
    duration: json.duration,
    fps: json.fps ?? null,
    formats,
    availableQualities,
    preview: {
      type: "youtube-embed",
      videoId
    }
  };
};

export const qualityToFormatSelector = (quality: string): string => {
  if (quality === "best") return "bv*+ba/b";
  if (quality === "source") return "bestvideo+bestaudio/best";
  const parsed = Number(quality.replace("p", ""));
  if (!Number.isFinite(parsed)) {
    throw new AppError("invalid_quality", "Selected quality is invalid.", 400);
  }
  return `bestvideo[height<=?${parsed}]+bestaudio/best[height<=?${parsed}]`;
};
