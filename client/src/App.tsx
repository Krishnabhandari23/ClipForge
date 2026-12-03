import { AlertTriangle, Download } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, apiUrl } from "./lib/api";
import { clamp } from "./lib/utils";
import { useAppStore } from "./stores/app-store";
import { Header } from "./components/header";
import { UrlInput } from "./components/url-input";
import { VideoMetadataCard } from "./components/video-metadata-card";
import { VideoPreviewPlayer } from "./components/video-preview-player";
import { VideoTimeline } from "./components/video-timeline";
import { ClipSelectionPanel } from "./components/clip-selection-panel";
import { ExportSettings } from "./components/export-settings";
import { ProcessingPanel } from "./components/processing-panel";
import { Button } from "./components/ui/button";
import { Card } from "./components/ui/card";
import { RecentJobs } from "./components/recent-jobs";

export const App = () => {
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [toolHealth, setToolHealth] = useState<{ ok: boolean; details?: string }>({ ok: true });
  const [zoom, setZoom] = useState(1);
  const [previewSignal, setPreviewSignal] = useState(0);
  const sseRef = useRef<EventSource | null>(null);
  const lastAutoDownloadedJob = useRef<string | null>(null);

  const {
    url,
    video,
    startTime,
    endTime,
    playhead,
    quality,
    format,
    mode,
    includeAudio,
    authorized,
    currentJob,
    recentJobs,
    setUrl,
    setVideo,
    setSelection,
    setPlayhead,
    setQuality,
    setFormat,
    setMode,
    setIncludeAudio,
    setAuthorized,
    setCurrentJob,
    setRecentJobs
  } = useAppStore();

  useEffect(() => {
    void api
      .getHealth()
      .then((health) => {
        setToolHealth({
          ok: health.ok,
          details: health.ok
            ? undefined
            : [health.tools.ytDlp.message, health.tools.ffmpeg.message, health.tools.ffprobe.message].filter(Boolean).join(" ")
        });
      })
      .catch(() => setToolHealth({ ok: false, details: "Unable to run startup health check." }));

    void api.recentJobs().then(setRecentJobs).catch(() => undefined);
  }, [setRecentJobs]);

  const analyze = async () => {
    setError(undefined);
    setLoadingInfo(true);
    try {
      const info = await api.getVideoInfo(url.trim());
      setVideo(info);
      setZoom(1);
    } catch (e) {
      setError((e as Error).message);
      setVideo(null);
    } finally {
      setLoadingInfo(false);
    }
  };

  const startSse = (jobId: string) => {
    sseRef.current?.close();
    const stream = new EventSource(apiUrl(`/api/clip/events/${encodeURIComponent(jobId)}`));
    sseRef.current = stream;
    stream.onmessage = (event) => {
      const next = JSON.parse(event.data);
      setCurrentJob(next);
      if (next.status === "completed" || next.status === "failed" || next.status === "cancelled" || next.status === "expired") {
        stream.close();
        void api.recentJobs().then(setRecentJobs).catch(() => undefined);
      }
    };
    stream.onerror = () => stream.close();
  };

  const createClip = async () => {
    if (!video) return;
    setError(undefined);
    try {
      const { jobId } = await api.createClip({
        url,
        startTime,
        endTime,
        quality,
        format,
        mode,
        includeAudio,
        authorized
      });
      startSse(jobId);
      const initial = await api.getJobStatus(jobId);
      setCurrentJob(initial);
      void api.recentJobs().then(setRecentJobs).catch(() => undefined);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const downloadClip = (jobId: string) => {
    const anchor = document.createElement("a");
    anchor.href = apiUrl(`/api/clip/download/${encodeURIComponent(jobId)}`);
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  useEffect(() => {
    if (!currentJob || currentJob.status !== "completed") return;
    if (lastAutoDownloadedJob.current === currentJob.jobId) return;
    lastAutoDownloadedJob.current = currentJob.jobId;
    downloadClip(currentJob.jobId);
  }, [currentJob]);

  const canCreate = useMemo(() => Boolean(video && endTime > startTime && endTime - startTime >= 0.1), [endTime, startTime, video]);

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6">
        {!toolHealth.ok ? (
          <Card className="flex items-start gap-3 border-rose-900/50 bg-rose-950/30 p-4 text-rose-200">
            <AlertTriangle className="mt-1" size={18} />
            <p className="text-sm">{toolHealth.details}</p>
          </Card>
        ) : null}
        <UrlInput value={url} loading={loadingInfo} error={error} onChange={setUrl} onAnalyze={analyze} onClear={() => setUrl("")} />

        {video ? (
          <>
            <VideoMetadataCard video={video} />
            <VideoPreviewPlayer
              videoId={video.videoId}
              startTime={startTime}
              endTime={endTime}
              playhead={playhead}
              previewSignal={previewSignal}
              onPlayheadChange={setPlayhead}
            />
            <VideoTimeline
              duration={video.duration}
              startTime={startTime}
              endTime={endTime}
              playhead={playhead}
              zoom={zoom}
              onSelectionChange={setSelection}
              onPlayheadChange={setPlayhead}
            />
            <Card className="flex flex-wrap gap-2 p-3">
              <Button size="sm" variant="outline" onClick={() => setZoom(clamp(zoom + 0.25, 1, 4))}>
                Zoom in
              </Button>
              <Button size="sm" variant="outline" onClick={() => setZoom(clamp(zoom - 0.25, 1, 4))}>
                Zoom out
              </Button>
              <Button size="sm" variant="outline" onClick={() => setZoom(1)}>
                Fit entire video
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setPlayhead(clamp(playhead - 1, 0, video.duration))}>
                Prev 1s
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setPlayhead(clamp(playhead + 1, 0, video.duration))}>
                Next 1s
              </Button>
            </Card>
            <ClipSelectionPanel
              duration={video.duration}
              fps={video.fps}
              playhead={playhead}
              startTime={startTime}
              endTime={endTime}
              onSetSelection={setSelection}
              onSetPlayhead={setPlayhead}
              onPreview={() => setPreviewSignal((value) => value + 1)}
            />
            <ExportSettings
              video={video}
              quality={quality}
              format={format}
              mode={mode}
              includeAudio={includeAudio}
              authorized={authorized}
              onQualityChange={setQuality}
              onFormatChange={setFormat}
              onModeChange={setMode}
              onAudioChange={setIncludeAudio}
              onAuthorizedChange={setAuthorized}
            />
            <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
              <p className="text-sm text-slate-400">
                Final validation happens on the backend, including source limits, timestamps, quality, and authorization confirmation.
              </p>
              <Button onClick={createClip} disabled={!canCreate}>
                <Download size={16} className="mr-2" />
                Create Clip & Download
              </Button>
            </Card>
          </>
        ) : null}
        <ProcessingPanel
          job={currentJob}
          onRetry={createClip}
          onCancel={() => {
            if (!currentJob) return;
            void api.cancelJob(currentJob.jobId).then(() => setCurrentJob({ ...currentJob, status: "cancelled", stage: "cancelled", message: "Cancelled by user." }));
          }}
        />
        <RecentJobs jobs={recentJobs} />
        <Card id="how-it-works" className="space-y-2 p-4 text-sm text-slate-300">
          <h2 className="font-semibold text-white">How it works</h2>
          <p>1) Analyze a supported YouTube URL.</p>
          <p>2) Set precise start/end timestamps with timeline handles.</p>
          <p>3) Choose quality/format and create the clip.</p>
          <p>4) ClipForge uses local yt-dlp and FFmpeg, then streams your clip to browser download.</p>
        </Card>
      </main>
    </div>
  );
};
