-- CreateTable
CREATE TABLE "RegistracniKod" (
    "id" TEXT NOT NULL,
    "kod" TEXT NOT NULL,
    "pouzito" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RegistracniKod_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RegistracniKod_kod_key" ON "RegistracniKod"("kod");
