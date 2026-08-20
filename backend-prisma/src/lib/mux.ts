import jwt from "jsonwebtoken";
import { ApiError } from "./api-error.js";
import { createPresignedDownloadUrl, isStoredAsset } from "./storage.js";

type MuxAssetResponse = {
  data?: {
    id?: string;
    status?: string;
    playback_ids?: Array<{ id?: string; policy?: string }>;
  };
  error?: { messages?: string[] };
};

export type MuxVideoReference = {
  assetId: string;
  playbackId: string;
  r2Key: string;
};

function muxCredentials() {
  const tokenId = process.env.MUX_TOKEN_ID?.trim();
  const tokenSecret = process.env.MUX_TOKEN_SECRET?.trim();
  if (!tokenId || !tokenSecret) {
    throw ApiError.badRequest("Mux video is not configured");
  }
  return Buffer.from(`${tokenId}:${tokenSecret}`).toString("base64");
}

export function isMuxVideo(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("mux://");
}

export function parseMuxVideo(value: string): MuxVideoReference | null {
  if (!isMuxVideo(value)) return null;
  try {
    const parsed = new URL(value);
    const assetId = parsed.hostname;
    const playbackId = parsed.pathname.replace(/^\//, "");
    const r2Key = parsed.searchParams.get("r2") || "";
    if (!assetId || !playbackId || !isStoredAsset(r2Key)) return null;
    return { assetId, playbackId, r2Key };
  } catch {
    return null;
  }
}

function muxVideoReference(input: MuxVideoReference) {
  return `mux://${input.assetId}/${input.playbackId}?r2=${encodeURIComponent(input.r2Key)}`;
}

export async function createMuxPreviewClip(input: {
  programId: string;
  videoRef: string;
  lessonTitle: string;
}) {
  const source = parseMuxVideo(input.videoRef);
  if (!source) throw ApiError.badRequest("A Mux lesson video is required");
  const rawKey = source.r2Key.replace(/^r2:\/\//, "");
  if (!rawKey.startsWith(`program-assets/${input.programId}/`)) {
    throw ApiError.forbidden("Video does not belong to this program");
  }

  // This is a separate media asset containing only seconds 0-10. Public users
  // never receive a token for the complete source asset.
  const response = await fetch("https://api.mux.com/video/v1/assets", {
    method: "POST",
    headers: {
      Authorization: `Basic ${muxCredentials()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      inputs: [{ url: `mux://assets/${source.assetId}`, start_time: 0, end_time: 10 }],
      playback_policies: ["signed"],
      video_quality: "basic",
      passthrough: `preview:${input.programId}`.slice(0, 255),
      meta: {
        title: `${input.lessonTitle} - 10 second preview`.slice(0, 120),
        external_id: input.programId,
      },
    }),
  });
  const payload = (await response.json().catch(() => ({}))) as MuxAssetResponse;
  if (!response.ok) {
    throw ApiError.badRequest(
      payload.error?.messages?.join(", ") || `Mux preview creation failed (${response.status})`
    );
  }
  const assetId = payload.data?.id;
  const playbackId = payload.data?.playback_ids?.find((item) => item.policy === "signed")?.id;
  if (!assetId || !playbackId) throw ApiError.badRequest("Mux did not return a preview playback ID");
  return {
    status: payload.data?.status || "preparing",
    videoRef: muxVideoReference({ assetId, playbackId, r2Key: source.r2Key }),
  };
}

export async function ingestR2VideoIntoMux(input: {
  programId: string;
  storageKey: string;
  filename: string;
}) {
  if (!isStoredAsset(input.storageKey)) {
    throw ApiError.badRequest("A private video file is required");
  }
  const rawKey = input.storageKey.replace(/^r2:\/\//, "");
  if (!rawKey.startsWith(`program-assets/${input.programId}/`)) {
    throw ApiError.forbidden("Video does not belong to this program");
  }

  // Mux downloads the original from this temporary URL. The R2 object remains
  // private and is retained as Skylent's source/archive copy.
  const sourceUrl = await createPresignedDownloadUrl({
    key: input.storageKey,
    expiresInSeconds: 24 * 60 * 60,
  });
  const response = await fetch("https://api.mux.com/video/v1/assets", {
    method: "POST",
    headers: {
      Authorization: `Basic ${muxCredentials()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      inputs: [{ url: sourceUrl }],
      playback_policies: ["signed"],
      video_quality: "basic",
      passthrough: input.storageKey.slice(0, 255),
      meta: {
        title: input.filename.slice(0, 120),
        external_id: input.programId,
      },
    }),
  });
  const payload = (await response.json().catch(() => ({}))) as MuxAssetResponse;
  if (!response.ok) {
    throw ApiError.badRequest(
      payload.error?.messages?.join(", ") || `Mux ingest failed (${response.status})`
    );
  }

  const assetId = payload.data?.id;
  const playbackId = payload.data?.playback_ids?.find(
    (item) => item.policy === "signed"
  )?.id;
  if (!assetId || !playbackId) {
    throw ApiError.badRequest("Mux did not return a signed playback ID");
  }

  return {
    assetId,
    playbackId,
    status: payload.data?.status || "preparing",
    videoRef: muxVideoReference({
      assetId,
      playbackId,
      r2Key: input.storageKey,
    }),
  };
}

export function createMuxPlaybackReference(value: string) {
  const video = parseMuxVideo(value);
  if (!video) throw ApiError.badRequest("Invalid Mux video reference");

  const keyId = process.env.MUX_SIGNING_KEY_ID?.trim();
  const encodedPrivateKey = process.env.MUX_SIGNING_PRIVATE_KEY?.trim();
  if (!keyId || !encodedPrivateKey) {
    throw ApiError.badRequest("Mux signed playback is not configured");
  }

  const privateKey = Buffer.from(encodedPrivateKey, "base64").toString("utf8");
  const restrictionId = process.env.MUX_PLAYBACK_RESTRICTION_ID?.trim();
  const token = jwt.sign(
    restrictionId ? { playback_restriction_id: restrictionId } : {},
    privateKey,
    {
      algorithm: "RS256",
      keyid: keyId,
      subject: video.playbackId,
      audience: "v",
      expiresIn: "8h",
    }
  );

  return `mux-playback://${video.playbackId}?token=${encodeURIComponent(token)}`;
}
