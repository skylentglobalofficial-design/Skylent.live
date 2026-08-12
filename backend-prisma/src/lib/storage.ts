import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ApiError } from "./api-error.js";

const storageRegion = process.env.S3_REGION || "auto";
const storageBucket = process.env.S3_BUCKET;

export function isStorageConfigured() {
  return Boolean(storageBucket && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY);
}

export function isStoredAsset(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("r2://");
}

function storageKey(value: string) {
  return value.replace(/^r2:\/\//, "");
}

function createS3Client() {
  if (!isStorageConfigured()) {
    throw ApiError.internal();
  }

  return new S3Client({
    region: storageRegion,
    endpoint: process.env.S3_ENDPOINT,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID!,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    },
  });
}

export async function createPresignedUploadUrl(input: {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
}) {
  if (!storageBucket) {
    throw ApiError.badRequest("Storage is not configured");
  }

  const command = new PutObjectCommand({
    Bucket: storageBucket,
    Key: input.key,
    ContentType: input.contentType,
  });

  const uploadUrl = await getSignedUrl(createS3Client(), command, {
    expiresIn: input.expiresInSeconds ?? 300,
  });

  return {
    uploadUrl,
    key: input.key,
    publicUrl: process.env.S3_PUBLIC_BASE_URL
      ? `${process.env.S3_PUBLIC_BASE_URL.replace(/\/$/, "")}/${input.key}`
      : null,
  };
}

export async function getStoredAssetObject(input: {
  key: string;
  range?: string;
}) {
  if (!storageBucket) {
    throw ApiError.badRequest("Storage is not configured");
  }

  return createS3Client().send(
    new GetObjectCommand({
      Bucket: storageBucket,
      Key: storageKey(input.key),
      ...(input.range ? { Range: input.range } : {}),
    })
  );
}

export async function createPresignedDownloadUrl(input: {
  key: string;
  contentType?: string;
  expiresInSeconds?: number;
}) {
  if (!storageBucket) {
    throw ApiError.badRequest("Storage is not configured");
  }

  const command = new GetObjectCommand({
    Bucket: storageBucket,
    Key: storageKey(input.key),
    ...(input.contentType ? { ResponseContentType: input.contentType } : {}),
  });

  return getSignedUrl(createS3Client(), command, {
    expiresIn: input.expiresInSeconds ?? 3600,
  });
}
