import { JobStatusResponse } from "@clipforge/shared";
import { Card } from "./ui/card";
import { formatClock } from "../lib/utils";
import { apiUrl } from "../lib/api";

interface Props {
  jobs: JobStatusResponse[];
}

export const RecentJobs = ({ jobs }: Props) => {
  if (!jobs.length) return null;
  return (
    <Card className="p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-200">Recent jobs (session)</h3>
      <div className="space-y-2">
        {jobs.map((job) => (
          <div key={job.jobId} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium">{job.meta?.title ?? "Untitled video"}</span>
              <span className="text-xs uppercase text-slate-400">{job.status}</span>
            </div>
            <p className="text-xs text-slate-400">
              {job.meta?.quality ?? "quality"} · {job.meta?.format ?? "format"} ·{" "}
              {job.meta?.startTime !== undefined && job.meta?.endTime !== undefined
                ? `${formatClock(job.meta.startTime)} → ${formatClock(job.meta.endTime)}`
                : "range unavailable"}
            </p>
            {job.status === "completed" ? (
              <a className="mt-1 inline-block text-xs text-accent hover:underline" href={apiUrl(`/api/clip/download/${encodeURIComponent(job.jobId)}`)}>
                Download
              </a>
            ) : null}
          </div>
        ))}
      </div>
    </Card>
  );
};
