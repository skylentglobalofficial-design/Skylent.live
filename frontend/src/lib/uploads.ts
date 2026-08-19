import { toast } from "sonner";
import { api } from "@/lib/api";

export const UPLOADS_NOT_CONFIGURED_MESSAGE = "Uploads are not configured yet";

export function isStoredAsset(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("r2://");
}

export function isMuxVideo(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("mux://");
}

export function notifyUploadsNotConfigured() {
  toast.info(UPLOADS_NOT_CONFIGURED_MESSAGE);
}

export function cleanUploadUrl(value: unknown) {
  const urlValue = String(value || "").trim();
  if (!urlValue) return "";

  try {
    const parsed = new URL(urlValue, "http://localhost");
    const localHost = ["localhost", "127.0.0.1", "0.0.0.0"].includes(
      parsed.hostname
    );
    return localHost && parsed.pathname.startsWith("/uploads/")
      ? ""
      : urlValue;
  } catch {
    return urlValue;
  }
}

export async function uploadProgramAsset(programId: string, file: File) {
  const allowed = new Set([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/zip",
    "video/mp4",
    "video/webm",
    "video/ogg",
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/svg+xml",
  ]);
  if (!allowed.has(file.type)) {
    throw new Error("This file type is not supported for program storage");
  }

  let data: { uploadUrl: string; storageKey?: string; key?: string };
  try {
    const response = await api.post(`/admin/programs/${programId}/assets/presign`, {
      filename: file.name,
      contentType: file.type,
    });
    data = response.data;
  } catch (error) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    throw new Error(
      response?.data?.message ||
        (error instanceof Error ? error.message : "Could not prepare the upload")
    );
  }

  const uploadResponse = await fetch(data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!uploadResponse.ok) {
    throw new Error(`R2 upload failed (${uploadResponse.status})`);
  }

  return String(data.storageKey || `r2://${data.key}`);
}

export async function uploadStudentProgramAssignment(
  slug: string,
  moduleId: string,
  file: File
) {
  const allowed = new Set([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/zip",
    "image/png",
    "image/jpeg",
    "image/webp",
  ]);
  if (!allowed.has(file.type)) {
    throw new Error("Upload a PDF, Word, PowerPoint, ZIP, or image file");
  }

  const { data } = await api.post(
    `/programs/${encodeURIComponent(slug)}/assignments/${moduleId}/submissions/presign`,
    { filename: file.name, contentType: file.type }
  );
  const uploadResponse = await fetch(data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!uploadResponse.ok) throw new Error(`R2 upload failed (${uploadResponse.status})`);
  return String(data.storageKey || `r2://${data.key}`);
}

export async function uploadProgramVideo(programId: string, file: File) {
  if (!["video/mp4", "video/webm", "video/ogg"].includes(file.type)) {
    throw new Error("Only MP4, WebM, and Ogg videos are supported");
  }

  // Retain the original in private R2 first, then let Mux ingest it through a
  // temporary server-generated R2 URL for adaptive signed playback.
  const storageKey = await uploadProgramAsset(programId, file);
  return ingestProgramVideo(programId, storageKey, file.name);
}

export async function ingestProgramVideo(
  programId: string,
  storageKey: string,
  filename = "program-video"
) {
  try {
    const { data } = await api.post(`/admin/programs/${programId}/assets/mux-ingest`, {
      storageKey,
      filename,
    });
    if (data?.videoRef) return String(data.videoRef);
    return storageKey;
  } catch {
    // Super Admin upload already landed in R2. Learner playback uses that file.
    return storageKey;
  }
}

export async function createProgramLessonPreview(
  programId: string,
  videoRef: string,
  lessonTitle: string
) {
  try {
    const { data } = await api.post(`/admin/programs/${programId}/preview`, {
      videoRef,
      lessonTitle,
    });
    return data;
  } catch (error) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    throw new Error(response?.data?.message || "Could not create the lesson preview");
  }
}
