-- CreateTable
CREATE TABLE "user_feature_grants" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "featureKey" TEXT NOT NULL,
    "grantedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_feature_grants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_feature_grants_userId_featureKey_key" ON "user_feature_grants"("userId", "featureKey");

-- CreateIndex
CREATE INDEX "user_feature_grants_organizationId_idx" ON "user_feature_grants"("organizationId");

-- AddForeignKey
ALTER TABLE "user_feature_grants" ADD CONSTRAINT "user_feature_grants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_feature_grants" ADD CONSTRAINT "user_feature_grants_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_feature_grants" ADD CONSTRAINT "user_feature_grants_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
