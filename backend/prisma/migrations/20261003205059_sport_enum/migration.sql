/*
  Warnings:

  - Changed the type of `sport` on the `Turnaj` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "Sport" AS ENUM ('FOTBAL', 'FUTSAL', 'BASKETBAL', 'VOLEJBAL', 'NOHEJBAL', 'FLORBAL', 'HOKEJBAL', 'HAZENA', 'RINGO', 'STOLNI_TENIS', 'TENIS', 'BADMINTON', 'VYBIJENA', 'OSTATNI');

-- AlterTable
ALTER TABLE "Turnaj" DROP COLUMN "sport",
ADD COLUMN     "sport" "Sport" NOT NULL;
