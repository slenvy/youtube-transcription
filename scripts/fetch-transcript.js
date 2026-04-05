#!/usr/bin/env node
import { getYoutubeTranscript } from "../lib/transcript.js";

const urlOrId = process.argv[2];

if (!urlOrId) {
  console.error(
    "Usage: node scripts/fetch-transcript.js <youtube-url-or-video-id>",
  );
  process.exit(1);
}

try {
  const { videoId, fullText, segments } = await getYoutubeTranscript(urlOrId);
  console.log(JSON.stringify({ videoId, segmentCount: segments.length }, null, 2));
  console.log("\n--- Transcript ---\n");
  console.log(fullText);
} catch (e) {
  const message = e instanceof Error ? e.message : String(e);
  console.error("Failed to fetch transcript:", message);
  process.exit(1);
}
