-- AlterTable
ALTER TABLE "trifecta_rounds" ADD COLUMN     "opened_user_ids" TEXT[] DEFAULT ARRAY[]::TEXT[];
