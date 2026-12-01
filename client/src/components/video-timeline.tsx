import { useMemo, useRef, useState, type PointerEvent } from "react";
import { clamp, formatClock } from "../lib/utils";
import { Card } from "./ui/card";

type Handle = "start" | "end" | null;

interface Props {
  duration: number;
  startTime: number;
  endTime: number;
  playhead: number;
  zoom: number;
  onSelectionChange: (start: number, end: number) => void;
  onPlayheadChange: (playhead: number) => void;
}

export const VideoTimeline = ({
  duration,
  startTime,
  endTime,
  playhead,
  zoom,
  onSelectionChange,
  onPlayheadChange
}: Props) => {
  const [activeHandle, setActiveHandle] = useState<Handle>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const width = useMemo(() => Math.max(100, 100 * zoom), [zoom]);
  const rulerTicks = useMemo(() => {
    const minTicks = 10;
    const maxTicks = 80;
    const raw = Math.round(12 * zoom);
    const tickCount = Math.max(minTicks, Math.min(maxTicks, raw));
    return Array.from({ length: tickCount + 1 }, (_, index) => {
      const ratio = index / tickCount;
      return {
        leftPercent: ratio * 100,
        time: ratio * duration,
        major: index % Math.max(1, Math.round(tickCount / 10)) === 0
      };
    });
  }, [duration, zoom]);

  const toPercent = (value: number) => (duration <= 0 ? 0 : (value / duration) * 100);

  const valueFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
    return ratio * duration;
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!activeHandle) return;
    const value = valueFromClientX(event.clientX);
    if (activeHandle === "start") {
      onSelectionChange(clamp(value, 0, endTime - 0.1), endTime);
    } else {
      onSelectionChange(startTime, clamp(value, startTime + 0.1, duration));
    }
  };

  return (
    <Card className="p-4">
      <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
        <span>Timeline</span>
        <span>{formatClock(duration)}</span>
      </div>
      <div className="overflow-x-auto">
        <div
          style={{ width: `${width}%` }}
          ref={trackRef}
          className="relative h-14 min-w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950"
          onPointerMove={onPointerMove}
          onPointerUp={() => setActiveHandle(null)}
          onPointerLeave={() => setActiveHandle(null)}
          onClick={(event) => {
            const value = valueFromClientX(event.clientX);
            onPlayheadChange(value);
          }}
        >
          <div className="pointer-events-none absolute inset-0">
            {rulerTicks.map((tick, index) => (
              <div
                key={`${tick.leftPercent}-${index}`}
                className={tick.major ? "absolute inset-y-0 w-px bg-slate-700/70" : "absolute inset-y-0 w-px bg-slate-800/60"}
                style={{ left: `${tick.leftPercent}%` }}
              />
            ))}
          </div>
          <div className="absolute inset-y-0 bg-slate-900/80" style={{ left: 0, width: `${toPercent(startTime)}%` }} />
          <div
            className="absolute inset-y-0 bg-accent/30"
            style={{ left: `${toPercent(startTime)}%`, width: `${toPercent(endTime - startTime)}%` }}
          />
          <div className="absolute inset-y-0 bg-slate-900/80" style={{ left: `${toPercent(endTime)}%`, right: 0 }} />
          <div
            className="absolute top-0 h-full w-1 bg-accent"
            style={{ left: `${toPercent(playhead)}%` }}
            title={`Playhead ${formatClock(playhead)}`}
          />
          <button
            className="absolute top-1/2 h-8 w-3 -translate-y-1/2 rounded bg-white"
            style={{ left: `calc(${toPercent(startTime)}% - 6px)` }}
            onPointerDown={(event) => {
              event.stopPropagation();
              event.currentTarget.setPointerCapture(event.pointerId);
              setActiveHandle("start");
            }}
            aria-label="Start handle"
          />
          <button
            className="absolute top-1/2 h-8 w-3 -translate-y-1/2 rounded bg-white"
            style={{ left: `calc(${toPercent(endTime)}% - 6px)` }}
            onPointerDown={(event) => {
              event.stopPropagation();
              event.currentTarget.setPointerCapture(event.pointerId);
              setActiveHandle("end");
            }}
            aria-label="End handle"
          />
        </div>
      </div>
      <div className="mt-2 grid grid-cols-6 gap-2 text-[10px] text-slate-500 md:grid-cols-10">
        {rulerTicks
          .filter((tick) => tick.major)
          .slice(0, 10)
          .map((tick, index) => (
            <span key={`${tick.time}-${index}`} className={index === 0 ? "text-left" : "text-right"}>
              {formatClock(tick.time, false)}
            </span>
          ))}
      </div>
    </Card>
  );
};
