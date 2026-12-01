import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { clamp, formatClock } from "../lib/utils";
import { YouTubePlayer } from "../types/global";

interface Props {
  videoId: string;
  startTime: number;
  endTime: number;
  playhead: number;
  previewSignal: number;
  onPlayheadChange: (value: number) => void;
}

const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];

export const VideoPreviewPlayer = ({ videoId, startTime, endTime, playhead, previewSignal, onPlayheadChange }: Props) => {
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [playbackRate, setPlaybackRate] = useState(1);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const timer = useRef<number | null>(null);
  const hostId = useMemo(() => `yt-player-${videoId}`, [videoId]);

  useEffect(() => {
    const setup = () => {
      if (!window.YT?.Player) return;
      playerRef.current = new window.YT.Player(hostId, {
        videoId,
        playerVars: { controls: 0, modestbranding: 1, rel: 0, playsinline: 1 },
        events: {
          onReady: () => setReady(true),
          onStateChange: (event: unknown) => {
            const state = (event as { data?: number }).data;
            setPlaying(state === window.YT?.PlayerState.PLAYING);
          }
        }
      });
    };

    if (window.YT?.Player) {
      setup();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    document.body.appendChild(script);
    window.onYouTubeIframeAPIReady = setup;

    return () => {
      if (timer.current) window.clearInterval(timer.current);
      playerRef.current?.destroy();
    };
  }, [hostId, videoId]);

  useEffect(() => {
    if (!ready) return;
    timer.current = window.setInterval(() => {
      const current = playerRef.current?.getCurrentTime() ?? 0;
      onPlayheadChange(current);
      if (current >= endTime && playing) {
        playerRef.current?.pauseVideo();
      }
    }, 120);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [endTime, onPlayheadChange, playing, ready]);

  useEffect(() => {
    if (!ready) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        togglePlay();
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        seekBy(event.shiftKey ? -1 : -5);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        seekBy(event.shiftKey ? 1 : 5);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const togglePlay = () => {
    if (!playerRef.current) return;
    if (playing) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  };

  const seekBy = (seconds: number) => {
    if (!playerRef.current) return;
    const next = clamp((playerRef.current.getCurrentTime() ?? playhead) + seconds, 0, playerRef.current.getDuration() || 0);
    playerRef.current.seekTo(next, true);
    onPlayheadChange(next);
  };

  const previewSelection = () => {
    if (!playerRef.current) return;
    playerRef.current.seekTo(startTime, true);
    onPlayheadChange(startTime);
    playerRef.current.playVideo();
  };

  useEffect(() => {
    if (!ready || !previewSignal) return;
    previewSelection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewSignal, ready]);

  return (
    <Card className="p-4">
      <div className="mb-3 text-sm text-slate-400">
        Preview uses YouTube embed playback for clip selection only. Download processing is handled separately by local yt-dlp + FFmpeg.
      </div>
      <div className="aspect-video overflow-hidden rounded-xl border border-slate-800 bg-black">
        <div id={hostId} className="h-full w-full" />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={togglePlay} disabled={!ready}>
          {playing ? <Pause size={14} className="mr-1" /> : <Play size={14} className="mr-1" />}
          {playing ? "Pause" : "Play"}
        </Button>
        <Button size="sm" variant="secondary" onClick={previewSelection} disabled={!ready}>
          Preview selected clip
        </Button>
        <Button size="sm" variant="ghost" onClick={() => seekBy(-1)} disabled={!ready}>
          -1s
        </Button>
        <Button size="sm" variant="ghost" onClick={() => seekBy(1)} disabled={!ready}>
          +1s
        </Button>
        <Button size="sm" variant="ghost" onClick={() => seekBy(-5)} disabled={!ready}>
          -5s
        </Button>
        <Button size="sm" variant="ghost" onClick={() => seekBy(5)} disabled={!ready}>
          +5s
        </Button>
        <div className="ml-auto flex items-center gap-2 text-sm text-slate-300">
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(event) => {
              const next = Number(event.target.value);
              setVolume(next);
              playerRef.current?.setVolume(next);
              if (next === 0) {
                playerRef.current?.mute();
                setMuted(true);
              } else {
                playerRef.current?.unMute();
                setMuted(false);
              }
            }}
          />
          <select
            className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs"
            value={playbackRate}
            onChange={(event) => {
              const next = Number(event.target.value);
              setPlaybackRate(next);
              playerRef.current?.setPlaybackRate(next);
            }}
          >
            {rates.map((rate) => (
              <option key={rate} value={rate}>
                {rate}x
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-2 text-sm text-slate-400">
        Playhead: {formatClock(playhead)} | Selection: {formatClock(startTime)} → {formatClock(endTime)}
      </div>
    </Card>
  );
};
