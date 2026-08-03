import { toast } from "sonner";

export const UPLOADS_NOT_CONFIGURED_MESSAGE = "Uploads are not configured yet";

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
