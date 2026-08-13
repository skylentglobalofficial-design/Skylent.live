import { UserRole } from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { ORG_FEATURE_KEYS, isOrgFeatureKey } from "../lib/features.js";
import { prisma } from "../lib/prisma.js";

function fullCollegeAccess() {
  return { fullAccess: true, features: [...ORG_FEATURE_KEYS] };
}

export async function getUserFeatureAccess(userId: string) {
  try {
    const grants = await prisma.userFeatureGrant.findMany({
      where: { userId },
      select: { featureKey: true },
    });
    if (grants.length === 0) {
      return fullCollegeAccess();
    }
    return {
      fullAccess: false,
      features: grants
        .map((grant) => grant.featureKey)
        .filter((key) => key !== "_none"),
    };
  } catch (error) {
    // Missing table (migration not deployed) must not 500 login/profile.
    console.error("getUserFeatureAccess failed; defaulting to full access", error);
    return fullCollegeAccess();
  }
}

export async function setUserFeatureAccess(input: {
  userId: string;
  actorId: string;
  fullAccess: boolean;
  features: string[];
}) {
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { id: true, role: true, organizationId: true },
  });
  if (!user) throw ApiError.notFound("User not found");
  if (!user.organizationId) {
    throw ApiError.badRequest("User is not in an organization");
  }
  if (user.role === UserRole.SUPER_ADMIN) {
    throw ApiError.badRequest("Super admin access cannot be limited this way");
  }

  const uniqueFeatures = Array.from(
    new Set(input.features.filter((key) => isOrgFeatureKey(key)))
  );

  await prisma.$transaction(async (tx) => {
    await tx.userFeatureGrant.deleteMany({ where: { userId: user.id } });
    if (!input.fullAccess && uniqueFeatures.length > 0) {
      await tx.userFeatureGrant.createMany({
        data: uniqueFeatures.map((featureKey) => ({
          userId: user.id,
          organizationId: user.organizationId!,
          featureKey,
          grantedById: input.actorId,
        })),
      });
    }
    if (!input.fullAccess && uniqueFeatures.length === 0) {
      await tx.userFeatureGrant.create({
        data: {
          userId: user.id,
          organizationId: user.organizationId!,
          featureKey: "_none",
          grantedById: input.actorId,
        },
      });
    }
  });

  return getUserFeatureAccess(user.id);
}
