/*
  Warnings:

  - A unique constraint covering the columns `[overovaciToken]` on the table `Uzivatel` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Uzivatel" ADD COLUMN     "emailOveren" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "overovaciToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Uzivatel_overovaciToken_key" ON "Uzivatel"("overovaciToken");
