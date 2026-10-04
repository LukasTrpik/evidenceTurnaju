/*
  Warnings:

  - You are about to drop the column `skola` on the `ZadostUcitel` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "ZadostUcitel" DROP COLUMN "skola",
ADD COLUMN     "vyrizeno" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "zprava" TEXT;
