-- CreateTable
CREATE TABLE "otoshidama2027_bear_rounds" (
    "id" SERIAL NOT NULL,
    "start_at" TIMESTAMP(3) NOT NULL,
    "wake_ms" INTEGER NOT NULL,
    "peeks_ms" INTEGER[],

    CONSTRAINT "otoshidama2027_bear_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otoshidama2027_bear_takes" (
    "round_id" INTEGER NOT NULL,
    "seat" TEXT NOT NULL,
    "amount" INTEGER,

    CONSTRAINT "otoshidama2027_bear_takes_pkey" PRIMARY KEY ("round_id","seat")
);

-- AddForeignKey
ALTER TABLE "otoshidama2027_bear_takes" ADD CONSTRAINT "otoshidama2027_bear_takes_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "otoshidama2027_bear_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;
