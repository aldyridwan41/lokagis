-- CreateTable
CREATE TABLE "wilayah" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "parentId" TEXT,
    "jumlahPenduduk" INTEGER,
    "luasWilayahKm2" DOUBLE PRECISION,
    "geometri" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wilayah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "umkm_kuliner" (
    "id" TEXT NOT NULL,
    "namaUmkm" TEXT NOT NULL,
    "namaPemilik" TEXT,
    "nik" TEXT,
    "alamat" TEXT,
    "noHp" TEXT,
    "kelurahanId" TEXT,
    "kecamatanId" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "umkm_kuliner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "poi" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "kelurahanId" TEXT,
    "kecamatanId" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "poi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "plan" TEXT NOT NULL DEFAULT 'free',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "wilayah_tipe_idx" ON "wilayah"("tipe");

-- CreateIndex
CREATE INDEX "wilayah_parentId_idx" ON "wilayah"("parentId");

-- CreateIndex
CREATE INDEX "umkm_kuliner_kelurahanId_idx" ON "umkm_kuliner"("kelurahanId");

-- CreateIndex
CREATE INDEX "umkm_kuliner_kecamatanId_idx" ON "umkm_kuliner"("kecamatanId");

-- CreateIndex
CREATE INDEX "poi_kelurahanId_idx" ON "poi"("kelurahanId");

-- CreateIndex
CREATE INDEX "poi_kecamatanId_idx" ON "poi"("kecamatanId");

-- CreateIndex
CREATE INDEX "poi_kategori_idx" ON "poi"("kategori");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
