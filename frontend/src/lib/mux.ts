export type MuxPlayback = {
  playbackId: string;
  token: string;
};

export function parseMuxPlayback(value: string): MuxPlayback | null {
  if (!value.startsWith("mux-playback://")) return null;
  try {
    const parsed = new URL(value);
    const playbackId = parsed.hostname;
    const token = parsed.searchParams.get("token") || "";
    return playbackId && token ? { playbackId, token } : null;
  } catch {
    return null;
  }
}
