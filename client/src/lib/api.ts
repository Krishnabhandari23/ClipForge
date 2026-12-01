import { ClipCreateRequest, HealthResponse, JobStatusResponse, VideoInfoResponse } from "@clipforge/shared";

const request = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    }
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error?.message ?? "Request failed.");
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
};

export const api = {
  getHealth: () => request<HealthResponse>("/api/health"),
  getVideoInfo: (url: string) => request<VideoInfoResponse>("/api/video/info", { method: "POST", body: JSON.stringify({ url }) }),
  createClip: (payload: ClipCreateRequest) =>
    request<{ jobId: string; status: string }>("/api/clip/create", { method: "POST", body: JSON.stringify(payload) }),
  getJobStatus: (jobId: string) => request<JobStatusResponse>(`/api/clip/status/${jobId}`),
  cancelJob: (jobId: string) => request<void>(`/api/clip/job/${jobId}`, { method: "DELETE" }),
  recentJobs: () => request<JobStatusResponse[]>("/api/clip/recent")
};
