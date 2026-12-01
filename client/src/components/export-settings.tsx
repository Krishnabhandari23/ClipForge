import { VideoInfoResponse } from "@clipforge/shared";
import { Card } from "./ui/card";

interface Props {
  video: VideoInfoResponse;
  quality: string;
  format: "mp4" | "mkv" | "webm";
  mode: "fast" | "precise";
  includeAudio: boolean;
  authorized: boolean;
  onQualityChange: (value: string) => void;
  onFormatChange: (value: "mp4" | "mkv" | "webm") => void;
  onModeChange: (value: "fast" | "precise") => void;
  onAudioChange: (value: boolean) => void;
  onAuthorizedChange: (value: boolean) => void;
}

export const ExportSettings = ({
  video,
  quality,
  format,
  mode,
  includeAudio,
  authorized,
  onQualityChange,
  onFormatChange,
  onModeChange,
  onAudioChange,
  onAuthorizedChange
}: Props) => {
  return (
    <Card className="space-y-4 p-4">
      <h3 className="text-sm font-semibold text-slate-200">Export Settings</h3>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-slate-400">Quality</span>
          <select
            className="h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3"
            value={quality}
            onChange={(event) => onQualityChange(event.target.value)}
          >
            {video.availableQualities.map((item) => (
              <option key={item} value={item}>
                {item.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-slate-400">Output format</span>
          <select
            className="h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3"
            value={format}
            onChange={(event) => onFormatChange(event.target.value as "mp4" | "mkv" | "webm")}
          >
            <option value="mp4">MP4 (recommended)</option>
            <option value="mkv">MKV</option>
            <option value="webm">WebM</option>
          </select>
        </label>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-slate-400">Trimming mode</span>
          <select
            className="h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3"
            value={mode}
            onChange={(event) => onModeChange(event.target.value as "fast" | "precise")}
          >
            <option value="fast">Fast (recommended, no re-encode)</option>
            <option value="precise">Precise (re-encode, closer cut accuracy)</option>
          </select>
        </label>
        <label className="mt-7 flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" checked={includeAudio} onChange={(event) => onAudioChange(event.target.checked)} />
          Include audio
        </label>
      </div>
      <p className="text-xs text-slate-500">
        Fast mode avoids video re-encoding and finishes sooner, but cuts may shift to nearby keyframes. Precise mode re-encodes and takes longer.
      </p>
      <label className="flex items-start gap-2 rounded-lg border border-slate-700 bg-slate-950/60 p-3 text-sm text-slate-300">
        <input type="checkbox" checked={authorized} onChange={(event) => onAuthorizedChange(event.target.checked)} className="mt-1" />
        I confirm I own this content or I am authorized to download and process it.
      </label>
    </Card>
  );
};
