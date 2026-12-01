import { z } from "zod";

const youtubeHostAllowlist = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be"
]);

const idRegex = /^[a-zA-Z0-9_-]{11}$/;

export const youtubeUrlSchema = z.string().url().refine((value) => {
  try {
    const url = new URL(value);
    return youtubeHostAllowlist.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}, "Only standard YouTube URLs are supported.");

export const parseYouTubeVideoId = (input: string): string | null => {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  if (!youtubeHostAllowlist.has(host)) {
    return null;
  }

  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    return idRegex.test(id) ? id : null;
  }

  if (url.pathname === "/watch") {
    const id = url.searchParams.get("v");
    return id && idRegex.test(id) ? id : null;
  }

  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length >= 2 && (parts[0] === "shorts" || parts[0] === "embed")) {
    return idRegex.test(parts[1]) ? parts[1] : null;
  }

  return null;
};
