import {
  fetchTranscript,
  YoutubeTranscriptDisabledError,
  YoutubeTranscriptError,
  YoutubeTranscriptNotAvailableError,
  YoutubeTranscriptNotAvailableLanguageError,
  YoutubeTranscriptTooManyRequestError,
  YoutubeTranscriptVideoUnavailableError,
} from "youtube-transcript/dist/youtube-transcript.esm.js";

/**
 * Best-effort YouTube video ID from URL or raw ID.
 * @param {string} input
 * @returns {string | null}
 */
export function extractYoutubeVideoId(input) {
  const s = String(input).trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id && /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const parts = u.pathname.split("/").filter(Boolean);
      const idx = parts.findIndex((p) =>
        ["embed", "v", "shorts", "live"].includes(p),
      );
      if (idx >= 0 && parts[idx + 1] && /^[\w-]{11}$/.test(parts[idx + 1])) {
        return parts[idx + 1];
      }
    }
  } catch {
    // not a valid URL
  }
  return null;
}

/**
 * Map library errors to HTTP status and a stable code for clients.
 * @param {unknown} err
 * @returns {{ status: number, code: string, message: string }}
 */
export function mapTranscriptError(err) {
  const message = err instanceof Error ? err.message : String(err);
  if (err instanceof YoutubeTranscriptVideoUnavailableError) {
    return { status: 404, code: "VIDEO_UNAVAILABLE", message };
  }
  if (err instanceof YoutubeTranscriptDisabledError) {
    return { status: 404, code: "TRANSCRIPT_DISABLED", message };
  }
  if (err instanceof YoutubeTranscriptNotAvailableError) {
    return { status: 404, code: "TRANSCRIPT_NOT_AVAILABLE", message };
  }
  if (err instanceof YoutubeTranscriptNotAvailableLanguageError) {
    return { status: 400, code: "LANGUAGE_NOT_AVAILABLE", message };
  }
  if (err instanceof YoutubeTranscriptTooManyRequestError) {
    return { status: 429, code: "RATE_LIMITED", message };
  }
  if (err instanceof YoutubeTranscriptError) {
    return { status: 502, code: "YOUTUBE_TRANSCRIPT_ERROR", message };
  }
  if (err && typeof err === "object" && "code" in err && err.code === "INVALID_INPUT") {
    return { status: 400, code: "INVALID_INPUT", message };
  }
  return { status: 500, code: "UNKNOWN_ERROR", message };
}

/**
 * @param {string} videoUrlOrId
 * @param {{ lang?: string }} [options]
 * @returns {Promise<{ videoId: string | null, segments: import('youtube-transcript').TranscriptResponse[], fullText: string }>}
 */
export async function getYoutubeTranscript(videoUrlOrId, options = {}) {
  if (!videoUrlOrId || typeof videoUrlOrId !== "string") {
    const err = new Error("Missing YouTube URL or video ID");
    err.code = "INVALID_INPUT";
    throw err;
  }
  const trimmed = videoUrlOrId.trim();
  if (!trimmed) {
    const err = new Error("Missing YouTube URL or video ID");
    err.code = "INVALID_INPUT";
    throw err;
  }

  const videoId = extractYoutubeVideoId(trimmed);
  const config =
    options.lang && typeof options.lang === "string"
      ? { lang: options.lang.trim() }
      : undefined;
  const segments = await fetchTranscript(trimmed, config);
  const fullText = segments
    .map((s) => s.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  return { videoId, segments, fullText };
}
