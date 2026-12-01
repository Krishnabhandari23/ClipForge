import { env } from "../config/env.js";
import { runSpawn } from "./process.js";

const getVersion = async (command: string, args: string[]): Promise<string | null> => {
  try {
    const result = await runSpawn(command, args, { timeoutMs: 8_000 });
    const text = `${result.stdout}\n${result.stderr}`.trim();
    return text.split(/\r?\n/)[0] ?? null;
  } catch {
    return null;
  }
};

export const getToolingHealth = async () => {
  const [ytDlpVersion, ffmpegVersion, ffprobeVersion] = await Promise.all([
    getVersion(env.ytDlpPath, ["--version"]),
    getVersion(env.ffmpegPath, ["-version"]),
    getVersion(env.ffprobePath, ["-version"])
  ]);

  return {
    ytDlp: {
      available: Boolean(ytDlpVersion),
      version: ytDlpVersion,
      message: ytDlpVersion ? undefined : "yt-dlp was not found. Install from https://github.com/yt-dlp/yt-dlp"
    },
    ffmpeg: {
      available: Boolean(ffmpegVersion),
      version: ffmpegVersion,
      message: ffmpegVersion ? undefined : "FFmpeg was not found. Install from https://ffmpeg.org/download.html"
    },
    ffprobe: {
      available: Boolean(ffprobeVersion),
      version: ffprobeVersion,
      message: ffprobeVersion ? undefined : "FFprobe was not found. Ensure it is in PATH with FFmpeg."
    }
  };
};
