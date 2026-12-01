import { ChildProcess } from "node:child_process";
import { ClipCreateRequest, JobStatusResponse, JobStage } from "@clipforge/shared";

export type InternalJobStatus = JobStatusResponse["status"];

export interface JobContext {
  id: string;
  request: ClipCreateRequest;
  status: InternalJobStatus;
  stage: JobStage;
  progressPercent: number | null;
  message: string;
  createdAt: Date;
  updatedAt: Date;
  error?: string;
  tempDir: string;
  sourceFilePath?: string;
  outputFilePath?: string;
  outputFileName?: string;
  sizeBytes?: number;
  process?: ChildProcess;
  meta?: JobStatusResponse["meta"];
}

export interface ProgressEvent {
  jobId: string;
  status: InternalJobStatus;
  stage: JobStage;
  progressPercent: number | null;
  message: string;
  updatedAt: string;
  error?: string;
  canDownload: boolean;
}
