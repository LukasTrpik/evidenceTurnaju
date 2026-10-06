/*
  Warnings:

  - You are about to drop the column `emailOveren` on the `Uzivatel` table. All the data in the column will be lost.
  - You are about to drop the column `overovaciToken` on the `Uzivatel` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Uzivatel_overovaciToken_key";

-- AlterTable
ALTER TABLE "Uzivatel" DROP COLUMN "emailOveren",
DROP COLUMN "overovaciToken";

-- CreateTable
CREATE TABLE "KodUcitel" (
    "id" TEXT NOT NULL,
    "kod" TEXT NOT NULL,
    "pouzity" BOOLEAN NOT NULL DEFAULT false,
    "vytvorilAdminId" TEXT NOT NULL,
    "pouzilUzivatelId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pouzitV" TIMESTAMP(3),

    CONSTRAINT "KodUcitel_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "KodUcitel_kod_key" ON "KodUcitel"("kod");

-- AddForeignKey
ALTER TABLE "KodUcitel" ADD CONSTRAINT "KodUcitel_vytvorilAdminId_fkey" FOREIGN KEY ("vytvorilAdminId") REFERENCES "Uzivatel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KodUcitel" ADD CONSTRAINT "KodUcitel_pouzilUzivatelId_fkey" FOREIGN KEY ("pouzilUzivatelId") REFERENCES "Uzivatel"("id") ON DELETE SET NULL ON UPDATE CASCADE;
