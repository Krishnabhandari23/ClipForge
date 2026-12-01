import { Copy, RotateCcw, ScissorsLineDashed } from "lucide-react";
import { useEffect, useState } from "react";
import { clamp, formatClock, parseClock } from "../lib/utils";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";

interface Props {
  duration: number;
  fps: number | null;
  playhead: number;
  startTime: number;
  endTime: number;
  onSetSelection: (start: number, end: number) => void;
  onSetPlayhead: (value: number) => void;
  onPreview: () => void;
}

export const ClipSelectionPanel = ({
  duration,
  fps,
  playhead,
  startTime,
  endTime,
  onSetSelection,
  onSetPlayhead,
  onPreview
}: Props) => {
  const [startInput, setStartInput] = useState(formatClock(startTime));
  const [endInput, setEndInput] = useState(formatClock(endTime));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStartInput(formatClock(startTime));
  }, [startTime]);

  useEffect(() => {
    setEndInput(formatClock(endTime));
  }, [endTime]);

  const applyFromInput = (type: "start" | "end", value: string) => {
    const parsed = parseClock(value);
    if (parsed === null) {
      setError("Use HH:MM:SS.mmm format.");
      return;
    }

    if (type === "start") {
      if (parsed >= endTime) {
        setError("Start time must be before end time.");
        return;
      }
      onSetSelection(parsed, endTime);
      setStartInput(formatClock(parsed));
    } else {
      if (parsed <= startTime) {
        setError("End time must be after start time.");
        return;
      }
      onSetSelection(startTime, Math.min(parsed, duration));
      setEndInput(formatClock(parsed));
    }
    setError(null);
  };

  const frameStep = fps && fps > 0 ? 1 / fps : 1 / 30;

  const setStartFromPlayhead = () => {
    const nextStart = clamp(playhead, 0, Math.max(0, endTime - 0.1));
    onSetSelection(nextStart, endTime);
    setStartInput(formatClock(nextStart));
    setError(null);
  };

  const setEndFromPlayhead = () => {
    const nextEnd = clamp(playhead, Math.min(duration, startTime + 0.1), duration);
    onSetSelection(startTime, nextEnd);
    setEndInput(formatClock(nextEnd));
    setError(null);
  };

  return (
    <Card className="space-y-4 p-4">
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-slate-400">Start (HH:MM:SS.mmm)</label>
          <Input
            value={startInput}
            onChange={(event) => setStartInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") applyFromInput("start", startInput);
            }}
            onBlur={() => applyFromInput("start", startInput)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-400">End (HH:MM:SS.mmm)</label>
          <Input
            value={endInput}
            onChange={(event) => setEndInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") applyFromInput("end", endInput);
            }}
            onBlur={() => applyFromInput("end", endInput)}
          />
        </div>
      </div>
      {error ? <p className="text-sm text-rose-400">{error}</p> : null}
      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
        <Button
          variant="secondary"
          size="sm"
          onClick={setStartFromPlayhead}
        >
          Set Start @ Playhead
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={setEndFromPlayhead}
        >
          Set End @ Playhead
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            onSetSelection(0, duration);
            setStartInput(formatClock(0));
            setEndInput(formatClock(duration));
          }}
        >
          Clear selection
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            onSetSelection(0, Math.min(30, duration));
            setStartInput(formatClock(0));
            setEndInput(formatClock(Math.min(30, duration)));
          }}
        >
          <RotateCcw size={14} className="mr-1" />
          Reset selection
        </Button>
        <Button variant="outline" size="sm" onClick={onPreview}>
          <ScissorsLineDashed size={14} className="mr-1" />
          Play selected section
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onSetPlayhead(clamp(playhead - frameStep, 0, duration))}
        >
          Frame -
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onSetPlayhead(clamp(playhead + frameStep, 0, duration))}
        >
          Frame +
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={async () => {
            const text = `Start ${formatClock(startTime)} | End ${formatClock(endTime)} | Clip ${formatClock(endTime - startTime)}`;
            await navigator.clipboard.writeText(text);
          }}
        >
          <Copy size={14} className="mr-1" />
          Copy timestamps
        </Button>
      </div>
      <div>
        <p className="mb-2 text-xs text-slate-400">Clip presets</p>
        <div className="flex flex-wrap gap-2">
          {[15, 30, 60, 90].map((seconds) => (
            <Button
              key={seconds}
              variant="secondary"
              size="sm"
              onClick={() => {
                const nextEnd = Math.min(duration, startTime + seconds);
                onSetSelection(startTime, Math.max(startTime + 0.1, nextEnd));
                setEndInput(formatClock(Math.max(startTime + 0.1, nextEnd)));
              }}
            >
              {seconds}s
            </Button>
          ))}
        </div>
      </div>
      <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-sm text-slate-300">
        Source: {formatClock(duration)} | Start: {formatClock(startTime)} | End: {formatClock(endTime)} | Selected:{" "}
        {formatClock(endTime - startTime)}
      </div>
    </Card>
  );
};
