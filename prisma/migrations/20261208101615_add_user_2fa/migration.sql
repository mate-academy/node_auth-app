-- AlterTable
ALTER TABLE "users" ADD COLUMN     "is_tfa_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "tfa_secret" TEXT;
