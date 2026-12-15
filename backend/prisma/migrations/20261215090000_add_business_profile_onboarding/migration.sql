-- AlterTable
ALTER TABLE "users" ADD COLUMN "hasCompletedBusinessProfile" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "business_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "namaUsaha" TEXT NOT NULL,
    "alamatUsaha" TEXT NOT NULL,
    "kecamatanUsaha" TEXT NOT NULL,
    "belumMemilikiLokasi" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "business_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "business_profiles_userId_key" ON "business_profiles"("userId");

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: pengguna yang sudah memiliki baris business_profiles dianggap selesai onboarding
UPDATE "users" AS u
SET "hasCompletedBusinessProfile" = true
WHERE EXISTS (
    SELECT 1 FROM "business_profiles" AS bp WHERE bp."userId" = u."id"
);
