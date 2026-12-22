-- CreateEnum
CREATE TYPE "Role" AS ENUM ('regular', 'admin');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'regular';
