/*
  Warnings:

  - The values [HOKEJBAL,STOLNI_TENIS,BADMINTON,VYBIJENA] on the enum `Sport` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "Sport_new" AS ENUM ('FOTBAL', 'FUTSAL', 'BASKETBAL', 'VOLEJBAL', 'NOHEJBAL', 'FLORBAL', 'HAZENA', 'RINGO', 'TENIS', 'OSTATNI');
ALTER TABLE "Turnaj" ALTER COLUMN "sport" TYPE "Sport_new" USING ("sport"::text::"Sport_new");
ALTER TYPE "Sport" RENAME TO "Sport_old";
ALTER TYPE "Sport_new" RENAME TO "Sport";
DROP TYPE "Sport_old";
COMMIT;
