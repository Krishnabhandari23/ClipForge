# ClipForge — YouTube Video Clipper & Downloader

ClipForge is a local, full-stack web app for creating precise clips from YouTube URLs you own or are authorized to download.

## Features

- Direct YouTube URL analysis (`watch`, `youtu.be`, `shorts`, `embed`)
- Metadata extraction with `yt-dlp`
- In-app preview (YouTube embed based) + custom timeline clipping UI
- Dual-handle clip selector with millisecond timestamp inputs
- Quality + format selection (MP4/MKV/WebM)
- Fast vs precise trim modes
- Fast mode is selected by default and stream-copies clips to avoid CPU-heavy re-encoding; precise mode is available when closer cut accuracy is more important than speed
- Downloads only the selected source section when yt-dlp/FFmpeg support it, with a full-source fallback for compatibility
- Backend job pipeline with live SSE progress
- Cancel job, retry by re-submitting, recent jobs list
- Final clip download streamed to browser
- Temp-file lifecycle cleanup and expiration
- Health endpoint checking `yt-dlp`, `ffmpeg`, `ffprobe`
- Security controls: URL allowlist, rate limits, validation, safe process args

## Tech Stack

- Frontend: React + Vite + TypeScript + Tailwind + Zustand + Lucide + shadcn-style UI primitives
- Backend: Node.js + Express + TypeScript + Zod
- Processing: yt-dlp + FFmpeg + FFprobe
- Shared package: typed contracts for API and job models

## Project Structure

```text
clipforge/
  client/
  server/
  shared/
  temp/
  .env.example
  package.json
```

## Requirements

- Node.js 20+
- npm 10+
- yt-dlp in PATH (or set `YT_DLP_PATH`)
- FFmpeg + FFprobe in PATH (or set `FFMPEG_PATH`, `FFPROBE_PATH`)

## Windows Setup

1. Install Node.js LTS
2. Install yt-dlp (official docs): https://github.com/yt-dlp/yt-dlp
3. Install FFmpeg (includes ffprobe): https://ffmpeg.org/download.html
4. Ensure binaries are in PATH:
   - `yt-dlp --version`
   - `ffmpeg -version`
   - `ffprobe -version`

## Installation

```bash
npm install
```

Copy env config:

```bash
copy .env.example .env
```

## Run Locally

```bash
npm run dev
```

- Client: `http://localhost:5173`
- Server: `http://localhost:8787`

## Production Build

```bash
npm run build
```

Run server build:

```bash
npm run start
```

## API

- `GET /api/health`
- `POST /api/video/info`
- `POST /api/clip/create`
- `GET /api/clip/status/:jobId`
- `GET /api/clip/events/:jobId` (SSE)
- `GET /api/clip/download/:jobId`
- `DELETE /api/clip/job/:jobId`
- `GET /api/clip/recent`

## Security Notes

- YouTube-only URL allowlist and ID extraction
- No arbitrary URL fetching from frontend inputs
- `spawn` argument arrays (no unsafe shell interpolation)
- Server-side validation with Zod
- Request rate limiting + payload limits
- Temp files only; automatic cleanup and expiry

## Limitations

- Preview uses YouTube embed APIs and is separate from processing streams.
- Frame-exact cuts depend on source and mode (`precise` recommended).
- Some restricted/private videos cannot be processed.
- Estimated output sizes are not guaranteed and may be unavailable.

## Troubleshooting

- **Health check fails**: verify binary paths and PATH setup.
- **Video unavailable**: try another authorized video or quality.
- **Quality not available**: pick a lower quality or `best`.
- **Slow trims**: use `fast` mode (keyframe-limited accuracy).
- **Download speed**: short selections are fetched as source sections where supported, rather than downloading the whole video first. Actual time still depends on the selected resolution, source availability, network speed, and local CPU; no fixed completion time can be guaranteed.
- **No download**: verify job status is `completed`, then retry.
- **No save prompt**: use the **Download Clip** button when the job is ready. The browser may save directly to its configured Downloads folder instead of prompting, depending on browser settings.

## Authorized-use Notice

Use ClipForge only for videos you own or are explicitly authorized to download and process.
ClipForge does not bypass DRM, paywalls, login walls, or other access protections.

## Screenshots

Add screenshots here after running locally:

- Dashboard
- Timeline clip selection
- Processing panel
- Completed job download state
