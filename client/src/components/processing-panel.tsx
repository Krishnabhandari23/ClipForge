import { JobStatusResponse } from "@clipforge/shared";
import { Loader2 } from "lucide-react";
import { apiUrl } from "../lib/api";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Progress } from "./ui/progress";

interface Props {
  job: JobStatusResponse | null;
  onCancel: () => void;
  onRetry: () => void;
}

export const ProcessingPanel = ({ job, onCancel, onRetry }: Props) => {
  if (!job) return null;

  const pending = job.status === "processing" || job.status === "queued";

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Processing Status</h3>
        <span className="text-xs uppercase tracking-wide text-slate-400">{job.status}</span>
      </div>
      <p className="text-sm text-slate-300">{job.message}</p>
      <Progress value={job.progressPercent} />
      <div className="flex items-center gap-2 text-sm text-slate-400">
        {pending ? <Loader2 className="animate-spin" size={14} /> : null}
        Stage: {job.stage}
      </div>
      {job.error ? <p className="text-sm text-rose-400">{job.error}</p> : null}
      <div className="flex gap-2">
        {pending ? (
          <Button variant="outline" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        {job.status === "completed" ? (
          <Button asChild size="sm">
            <a href={apiUrl(`/api/clip/download/${encodeURIComponent(job.jobId)}`)} download={job.outputFileName ?? `clipforge_${job.jobId}.mp4`}>
              Download Clip
            </a>
          </Button>
        ) : null}
        {job.status === "failed" || job.status === "cancelled" ? (
          <Button size="sm" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
      </div>
    </Card>
  );
};
