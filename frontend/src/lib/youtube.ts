/** Shared YouTube helpers for program builder + open-learner player. */

const YT_HOSTS = new Set([
  "youtube.com",
  "m.youtube.com",
  "www.youtube.com",
  "youtu.be",
  "www.youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

export function isYouTubeUrl(value: string): boolean {
  return Boolean(getYoutubeId(value));
}

/**
 * Extract 11-char video id from common YouTube URL shapes:
 * watch?v=, youtu.be/, /embed/, /shorts/, /live/
 */
export function getYoutubeId(url: string | null | undefined): string | null {
  if (!url?.trim()) return null;
  const raw = url.trim();

  // Bare id
  if (/^[\w-]{11}$/.test(raw)) return raw;

  try {
    const parsed = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (!YT_HOSTS.has(host) && !YT_HOSTS.has(parsed.hostname.toLowerCase())) {
      // allow if path looks like youtube embed without matching host set fully
      if (!host.includes("youtu")) return null;
    }

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[\w-]{11}$/.test(id) ? id : null;
    }

    const v = parsed.searchParams.get("v");
    if (v && /^[\w-]{11}$/.test(v)) return v;

    const parts = parsed.pathname.split("/").filter(Boolean);
    // /embed/ID, /shorts/ID, /live/ID, /v/ID
    const marker = parts.findIndex((p) =>
      ["embed", "shorts", "live", "v"].includes(p)
    );
    if (marker >= 0 && parts[marker + 1] && /^[\w-]{11}$/.test(parts[marker + 1])) {
      return parts[marker + 1];
    }

    return null;
  } catch {
    // Fallback regex
    const match = raw.match(
      /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:embed\/|v\/|shorts\/|live\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
    );
    return match?.[1] ?? null;
  }
}

export function youtubeEmbedUrl(videoId: string, opts?: { enableJsApi?: boolean }) {
  const params = new URLSearchParams({
    rel: "0",
    modestbranding: "1",
    playsinline: "1",
  });
  if (opts?.enableJsApi) {
    params.set("enablejsapi", "1");
    params.set("origin", typeof window !== "undefined" ? window.location.origin : "");
  }
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
}

/** Minimum watch % to auto-complete a lecture (mirrors LMS minWatchPct default). */
export const PROGRAM_MIN_WATCH_PCT = 90;
