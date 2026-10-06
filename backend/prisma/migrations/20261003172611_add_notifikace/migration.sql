-- CreateEnum
CREATE TYPE "TypNotifikace" AS ENUM ('UCITEL_SCHVALEN', 'UCITEL_ZAMITNUT', 'SYSTEM');

-- CreateTable
CREATE TABLE "Notifikace" (
    "id" TEXT NOT NULL,
    "uzivatelId" TEXT NOT NULL,
    "typ" "TypNotifikace" NOT NULL,
    "zprava" TEXT NOT NULL,
    "prectena" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notifikace_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Notifikace" ADD CONSTRAINT "Notifikace_uzivatelId_fkey" FOREIGN KEY ("uzivatelId") REFERENCES "Uzivatel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
