-- CreateEnum
CREATE TYPE "Role" AS ENUM ('UZIVATEL', 'UCITEL', 'ADMIN');

-- CreateEnum
CREATE TYPE "ZadostStav" AS ENUM ('PROBIHA', 'PRIJMUTA', 'ODMITNUTA');

-- CreateEnum
CREATE TYPE "TurnajTyp" AS ENUM ('PLAYOFF', 'SKUPINY_PLAYOFF');

-- CreateEnum
CREATE TYPE "TurnajStav" AS ENUM ('PRIPRAVUJE_SE', 'PROBIHA', 'DOKONCENO');

-- CreateEnum
CREATE TYPE "FazeTyp" AS ENUM ('SKUPINOVA', 'CTVRTFINALE', 'SEMIFINALE', 'FINALE', 'O_TRETI_MISTO');

-- CreateEnum
CREATE TYPE "ZapasStav" AS ENUM ('PRIPRAVENO', 'LIVE', 'DOKONCENO');

-- CreateEnum
CREATE TYPE "ZdrojTyp" AS ENUM ('VITEZ', 'PORAZENY');

-- CreateTable
CREATE TABLE "Uzivatel" (
    "id" TEXT NOT NULL,
    "jmeno" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "heslo" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'UZIVATEL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Uzivatel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ZadostUcitel" (
    "id" TEXT NOT NULL,
    "uzivatelId" TEXT NOT NULL,
    "skola" TEXT NOT NULL,
    "stav" "ZadostStav" NOT NULL DEFAULT 'PROBIHA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ZadostUcitel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Turnaj" (
    "id" TEXT NOT NULL,
    "ucitelId" TEXT NOT NULL,
    "nazev" TEXT NOT NULL,
    "sport" TEXT NOT NULL,
    "lokace" TEXT,
    "datum" TIMESTAMP(3) NOT NULL,
    "typ" "TurnajTyp" NOT NULL,
    "hratOTretiMisto" BOOLEAN NOT NULL DEFAULT true,
    "pocetSkupin" INTEGER,
    "pocetPostupujicich" INTEGER,
    "vitezTymId" TEXT,
    "stav" "TurnajStav" NOT NULL DEFAULT 'PRIPRAVUJE_SE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Turnaj_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TurnajFaze" (
    "id" TEXT NOT NULL,
    "turnajId" TEXT NOT NULL,
    "typ" "FazeTyp" NOT NULL,
    "poradi" INTEGER NOT NULL,

    CONSTRAINT "TurnajFaze_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TurnajTymy" (
    "id" TEXT NOT NULL,
    "turnajId" TEXT NOT NULL,
    "nazev" TEXT NOT NULL,
    "trida" TEXT,

    CONSTRAINT "TurnajTymy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Soupiska" (
    "id" TEXT NOT NULL,
    "turnajTymId" TEXT NOT NULL,
    "jmeno" TEXT NOT NULL,
    "prijmeni" TEXT NOT NULL,
    "cislo" INTEGER,

    CONSTRAINT "Soupiska_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Skupiny" (
    "id" TEXT NOT NULL,
    "fazeId" TEXT NOT NULL,
    "nazev" TEXT NOT NULL,

    CONSTRAINT "Skupiny_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkupinyTymy" (
    "skupinaId" TEXT NOT NULL,
    "tymId" TEXT NOT NULL,

    CONSTRAINT "SkupinyTymy_pkey" PRIMARY KEY ("skupinaId","tymId")
);

-- CreateTable
CREATE TABLE "Zapasy" (
    "id" TEXT NOT NULL,
    "skupinyId" TEXT,
    "fazeId" TEXT NOT NULL,
    "tym1Id" TEXT,
    "tym2Id" TEXT,
    "skore1" INTEGER,
    "skore2" INTEGER,
    "stav" "ZapasStav" NOT NULL DEFAULT 'PRIPRAVENO',
    "casZapasu" TIMESTAMP(3),
    "zahajenoV" TIMESTAMP(3),
    "dokoncenoV" TIMESTAMP(3),

    CONSTRAINT "Zapasy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sety" (
    "id" TEXT NOT NULL,
    "zapasId" TEXT NOT NULL,
    "cislo" INTEGER NOT NULL,
    "skore1" INTEGER NOT NULL,
    "skore2" INTEGER NOT NULL,

    CONSTRAINT "Sety_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ZdrojZapasu" (
    "id" TEXT NOT NULL,
    "cilovyZapasId" TEXT NOT NULL,
    "zdrojovyZapasId" TEXT NOT NULL,
    "strana" INTEGER NOT NULL,
    "typ" "ZdrojTyp" NOT NULL,

    CONSTRAINT "ZdrojZapasu_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Uzivatel_email_key" ON "Uzivatel"("email");

-- AddForeignKey
ALTER TABLE "ZadostUcitel" ADD CONSTRAINT "ZadostUcitel_uzivatelId_fkey" FOREIGN KEY ("uzivatelId") REFERENCES "Uzivatel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Turnaj" ADD CONSTRAINT "Turnaj_ucitelId_fkey" FOREIGN KEY ("ucitelId") REFERENCES "Uzivatel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Turnaj" ADD CONSTRAINT "Turnaj_vitezTymId_fkey" FOREIGN KEY ("vitezTymId") REFERENCES "TurnajTymy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TurnajFaze" ADD CONSTRAINT "TurnajFaze_turnajId_fkey" FOREIGN KEY ("turnajId") REFERENCES "Turnaj"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TurnajTymy" ADD CONSTRAINT "TurnajTymy_turnajId_fkey" FOREIGN KEY ("turnajId") REFERENCES "Turnaj"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Soupiska" ADD CONSTRAINT "Soupiska_turnajTymId_fkey" FOREIGN KEY ("turnajTymId") REFERENCES "TurnajTymy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Skupiny" ADD CONSTRAINT "Skupiny_fazeId_fkey" FOREIGN KEY ("fazeId") REFERENCES "TurnajFaze"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkupinyTymy" ADD CONSTRAINT "SkupinyTymy_skupinaId_fkey" FOREIGN KEY ("skupinaId") REFERENCES "Skupiny"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkupinyTymy" ADD CONSTRAINT "SkupinyTymy_tymId_fkey" FOREIGN KEY ("tymId") REFERENCES "TurnajTymy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Zapasy" ADD CONSTRAINT "Zapasy_skupinyId_fkey" FOREIGN KEY ("skupinyId") REFERENCES "Skupiny"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Zapasy" ADD CONSTRAINT "Zapasy_fazeId_fkey" FOREIGN KEY ("fazeId") REFERENCES "TurnajFaze"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Zapasy" ADD CONSTRAINT "Zapasy_tym1Id_fkey" FOREIGN KEY ("tym1Id") REFERENCES "TurnajTymy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Zapasy" ADD CONSTRAINT "Zapasy_tym2Id_fkey" FOREIGN KEY ("tym2Id") REFERENCES "TurnajTymy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sety" ADD CONSTRAINT "Sety_zapasId_fkey" FOREIGN KEY ("zapasId") REFERENCES "Zapasy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZdrojZapasu" ADD CONSTRAINT "ZdrojZapasu_cilovyZapasId_fkey" FOREIGN KEY ("cilovyZapasId") REFERENCES "Zapasy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZdrojZapasu" ADD CONSTRAINT "ZdrojZapasu_zdrojovyZapasId_fkey" FOREIGN KEY ("zdrojovyZapasId") REFERENCES "Zapasy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
