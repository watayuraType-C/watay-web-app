-- CreateTable
CREATE TABLE "otoshidama2027_chase_runs" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "run_id" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "start_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "otoshidama2027_chase_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otoshidama2027_chase_runners" (
    "seat" TEXT NOT NULL,
    "ended_ms" INTEGER,
    "finished" BOOLEAN NOT NULL DEFAULT false,
    "forced" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "otoshidama2027_chase_runners_pkey" PRIMARY KEY ("seat")
);
