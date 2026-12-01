import { create } from "zustand";
import { JobStatusResponse, VideoInfoResponse } from "@clipforge/shared";
import { clamp } from "../lib/utils";

interface AppState {
  url: string;
  video: VideoInfoResponse | null;
  startTime: number;
  endTime: number;
  playhead: number;
  quality: string;
  format: "mp4" | "mkv" | "webm";
  mode: "fast" | "precise";
  includeAudio: boolean;
  authorized: boolean;
  currentJob: JobStatusResponse | null;
  recentJobs: JobStatusResponse[];
  setUrl: (url: string) => void;
  setVideo: (video: VideoInfoResponse | null) => void;
  setSelection: (start: number, end: number) => void;
  setStartTime: (value: number) => void;
  setEndTime: (value: number) => void;
  setPlayhead: (value: number) => void;
  setQuality: (value: string) => void;
  setFormat: (value: "mp4" | "mkv" | "webm") => void;
  setMode: (value: "fast" | "precise") => void;
  setIncludeAudio: (value: boolean) => void;
  setAuthorized: (value: boolean) => void;
  setCurrentJob: (job: JobStatusResponse | null) => void;
  setRecentJobs: (jobs: JobStatusResponse[]) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  url: "",
  video: null,
  startTime: 0,
  endTime: 0,
  playhead: 0,
  quality: "best",
  format: "mp4",
  mode: "fast",
  includeAudio: true,
  authorized: false,
  currentJob: null,
  recentJobs: [],
  setUrl: (url) => set({ url }),
  setVideo: (video) =>
    set({
      video,
      quality: video?.availableQualities.includes("best") ? "best" : (video?.availableQualities[0] ?? "best"),
      startTime: 0,
      endTime: video ? Math.min(video.duration, 30) : 0,
      playhead: 0
    }),
  setSelection: (start, end) => {
    const duration = get().video?.duration ?? 0;
    const nextStart = clamp(start, 0, Math.max(0, duration - 0.1));
    const nextEnd = clamp(end, nextStart + 0.1, duration);
    set({ startTime: nextStart, endTime: nextEnd, playhead: clamp(get().playhead, nextStart, nextEnd) });
  },
  setStartTime: (value) => get().setSelection(value, get().endTime),
  setEndTime: (value) => get().setSelection(get().startTime, value),
  setPlayhead: (value) => {
    const duration = get().video?.duration ?? 0;
    set({ playhead: clamp(value, 0, duration) });
  },
  setQuality: (quality) => set({ quality }),
  setFormat: (format) => set({ format }),
  setMode: (mode) => set({ mode }),
  setIncludeAudio: (includeAudio) => set({ includeAudio }),
  setAuthorized: (authorized) => set({ authorized }),
  setCurrentJob: (currentJob) => set({ currentJob }),
  setRecentJobs: (recentJobs) => set({ recentJobs })
}));
