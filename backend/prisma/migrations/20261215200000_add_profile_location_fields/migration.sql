-- AlterTable
ALTER TABLE "business_profiles"
  ALTER COLUMN "namaUsaha" DROP NOT NULL,
  ALTER COLUMN "alamatUsaha" DROP NOT NULL,
  ALTER COLUMN "kecamatanUsaha" DROP NOT NULL,
  ADD COLUMN "memilikiUsahaKuliner" BOOLEAN,
  ADD COLUMN "kecamatanUsahaId" TEXT,
  ADD COLUMN "kecamatanDiminatiId" TEXT,
  ADD COLUMN "kecamatanDomisiliId" TEXT,
  ADD COLUMN "alamatRumah" TEXT;
