-- AlterTable
ALTER TABLE "users" ADD COLUMN     "pending_tfa_expires_at" TIMESTAMP(3),
ADD COLUMN     "pending_tfa_secret" TEXT;
