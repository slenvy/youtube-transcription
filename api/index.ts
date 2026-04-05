import {
  getYoutubeTranscript,
  mapTranscriptError,
} from "../lib/transcript.js";

function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

export async function GET() {
  return json({
    ok: true,
    message: "API is running",
  });
}

export async function POST(request: Request) {
  let body: { videoUrl?: unknown; lang?: unknown };
  try {
    body = (await request.json()) ?? {};
  } catch {
    return json(
      {
        ok: false,
        code: "INVALID_JSON",
        message: "Request body must be JSON.",
      },
      400,
    );
  }

  const { videoUrl, lang } = body;
  if (!videoUrl || typeof videoUrl !== "string") {
    return json(
      {
        ok: false,
        code: "INVALID_INPUT",
        message:
          "Body must include a string `videoUrl` (YouTube link or video ID).",
      },
      400,
    );
  }

  try {
    const opts =
      lang && typeof lang === "string" ? { lang } : undefined;
    const { videoId, segments, fullText } = await getYoutubeTranscript(
      videoUrl,
      opts,
    );

    return json({
      ok: true,
      videoUrl,
      videoId,
      fullText,
      segments,
    });
  } catch (err) {
    const { status, code, message } = mapTranscriptError(err);
    return json({ ok: false, code, message }, status);
  }
}
