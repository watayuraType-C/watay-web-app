-- AlterTable
ALTER TABLE "otoshidama2027_bear_takes" ADD COLUMN     "caught" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "otoshidama2027_seat_clears" (
    "challenge_no" INTEGER NOT NULL,
    "seat" TEXT NOT NULL,
    "cleared_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otoshidama2027_seat_clears_pkey" PRIMARY KEY ("challenge_no","seat")
);
