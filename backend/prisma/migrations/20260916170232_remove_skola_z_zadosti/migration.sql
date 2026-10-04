/*
  Warnings:

  - A unique constraint covering the columns `[uzivatelId]` on the table `ZadostUcitel` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "ZadostUcitel_uzivatelId_key" ON "ZadostUcitel"("uzivatelId");
