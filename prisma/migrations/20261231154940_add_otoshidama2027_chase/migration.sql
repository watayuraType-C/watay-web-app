-- CreateTable
CREATE TABLE "otoshidama2027_chases" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "run_id" TEXT NOT NULL,
    "start_at" TIMESTAMP(3) NOT NULL,
    "captured_at" TIMESTAMP(3),

    CONSTRAINT "otoshidama2027_chases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otoshidama2027_chase_seats" (
    "seat" TEXT NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "net_at" TIMESTAMP(3),

    CONSTRAINT "otoshidama2027_chase_seats_pkey" PRIMARY KEY ("seat")
);
