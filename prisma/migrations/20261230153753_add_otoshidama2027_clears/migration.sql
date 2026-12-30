-- CreateTable
CREATE TABLE "otoshidama2027_clears" (
    "challenge_no" INTEGER NOT NULL,
    "cleared_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otoshidama2027_clears_pkey" PRIMARY KEY ("challenge_no")
);
