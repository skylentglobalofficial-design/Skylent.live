import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/api-error.js";

export function listPlatformSettings() {
  return prisma.platformSetting.findMany({
    orderBy: { key: "asc" },
  });
}

export async function getPlatformSetting(key: string) {
  const setting = await prisma.platformSetting.findUnique({
    where: { key },
  });

  if (!setting) {
    throw ApiError.notFound("Platform setting not found");
  }

  return setting;
}

export function upsertPlatformSetting(input: { key: string; value: string }) {
  return prisma.platformSetting.upsert({
    where: { key: input.key },
    create: {
      key: input.key,
      value: input.value,
    },
    update: {
      value: input.value,
    },
  });
}
