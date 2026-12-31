-- CreateTable
CREATE TABLE "otoshidama2027_timer_seats" (
    "seat" TEXT NOT NULL,
    "round_id" TEXT NOT NULL,
    "target_sec" INTEGER NOT NULL,
    "tolerance_ms" INTEGER NOT NULL,
    "started_at" TIMESTAMP(3),
    "stopped_ms" INTEGER,
    "forced" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "otoshidama2027_timer_seats_pkey" PRIMARY KEY ("seat")
);

-- CreateTable
CREATE TABLE "otoshidama2027_timer_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "difficulty" TEXT NOT NULL,

    CONSTRAINT "otoshidama2027_timer_settings_pkey" PRIMARY KEY ("id")
);
