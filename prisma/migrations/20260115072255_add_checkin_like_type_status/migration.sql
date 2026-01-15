-- CreateEnum
CREATE TYPE "CheckInType" AS ENUM ('VUI_CHOI', 'AN_UONG');

-- CreateEnum
CREATE TYPE "CheckInStatus" AS ENUM ('DANG_HOAT_DONG', 'TAM_NGUNG_HOAT_DONG', 'DUNG_HOAT_DONG');

-- AlterTable
ALTER TABLE "CheckIn" ADD COLUMN     "likeCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "status" "CheckInStatus",
ADD COLUMN     "type" "CheckInType";
