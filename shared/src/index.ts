export type ClipMode = "fast" | "precise";
export type OutputFormat = "mp4" | "mkv" | "webm";

export interface ToolStatus {
  available: boolean;
  version: string | null;
  message?: string;
}

export interface HealthResponse {
  ok: boolean;
  tools: {
    ytDlp: ToolStatus;
    ffmpeg: ToolStatus;
    ffprobe: ToolStatus;
  };
}

export interface VideoFormatInfo {
  id: string;
  ext: string | null;
  resolution: string | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  vcodec: string | null;
  acodec: string | null;
  filesize: number | null;
  hasVideo: boolean;
  hasAudio: boolean;
}

export interface VideoInfoResponse {
  title: string;
  videoId: string;
  thumbnail: string | null;
  duration: number;
  fps: number | null;
  formats: VideoFormatInfo[];
  availableQualities: string[];
  preview: {
    type: "youtube-embed";
    videoId: string;
    reason?: string;
  };
}

export interface ClipCreateRequest {
  url: string;
  startTime: number;
  endTime: number;
  quality: string;
  format: OutputFormat;
  mode: ClipMode;
  includeAudio: boolean;
  authorized: boolean;
}

export type JobStage =
  | "queued"
  | "validating-url"
  | "fetching-video-information"
  | "preparing-media"
  | "downloading-source-streams"
  | "merging-streams"
  | "trimming-video"
  | "processing-output"
  | "validating-final-file"
  | "ready-to-download"
  | "failed"
  | "cancelled";

export interface JobStatusResponse {
  jobId: string;
  status: "queued" | "processing" | "completed" | "failed" | "cancelled" | "expired";
  stage: JobStage;
  progressPercent: number | null;
  message: string;
  error?: string;
  canDownload: boolean;
  outputFileName?: string;
  createdAt: string;
  updatedAt: string;
  meta?: {
    title?: string;
    quality?: string;
    format?: OutputFormat;
    startTime?: number;
    endTime?: number;
  };
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
