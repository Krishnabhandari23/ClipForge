import { cn } from "../../lib/utils";

interface ProgressProps {
  value: number | null;
  className?: string;
}

export const Progress = ({ value, className }: ProgressProps) => {
  const width = value === null ? "40%" : `${Math.max(0, Math.min(100, value))}%`;
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-800", className)}>
      <div
        className={cn("h-full rounded-full bg-accent transition-all", value === null ? "animate-pulse" : "")}
        style={{ width }}
      />
    </div>
  );
};
