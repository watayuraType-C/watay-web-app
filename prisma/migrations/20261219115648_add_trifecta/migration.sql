-- CreateTable
CREATE TABLE "trifecta_tables" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "admin_user_id" TEXT NOT NULL,
    "phase" TEXT NOT NULL DEFAULT 'WAITING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trifecta_tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trifecta_members" (
    "table_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trifecta_members_pkey" PRIMARY KEY ("table_id","user_id")
);

-- CreateTable
CREATE TABLE "trifecta_rounds" (
    "id" TEXT NOT NULL,
    "table_id" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "question" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "owner_user_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMP(3),

    CONSTRAINT "trifecta_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trifecta_picks" (
    "round_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "picks" INTEGER[],
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "hit_type" TEXT,
    "points" INTEGER,

    CONSTRAINT "trifecta_picks_pkey" PRIMARY KEY ("round_id","user_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "trifecta_tables_name_key" ON "trifecta_tables"("name");

-- CreateIndex
CREATE INDEX "trifecta_members_user_id_idx" ON "trifecta_members"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "trifecta_rounds_table_id_seq_key" ON "trifecta_rounds"("table_id", "seq");

-- CreateIndex
CREATE INDEX "trifecta_picks_user_id_idx" ON "trifecta_picks"("user_id");

-- AddForeignKey
ALTER TABLE "trifecta_tables" ADD CONSTRAINT "trifecta_tables_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trifecta_members" ADD CONSTRAINT "trifecta_members_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "trifecta_tables"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trifecta_members" ADD CONSTRAINT "trifecta_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trifecta_rounds" ADD CONSTRAINT "trifecta_rounds_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "trifecta_tables"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trifecta_rounds" ADD CONSTRAINT "trifecta_rounds_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trifecta_picks" ADD CONSTRAINT "trifecta_picks_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "trifecta_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trifecta_picks" ADD CONSTRAINT "trifecta_picks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Prisma のスキーマでは書けない制約。アプリ側の検証をすり抜けた不正な値を、DBでも拒否する(二重の安全装置)

-- 選択肢は、文字列7個の配列
ALTER TABLE "trifecta_rounds" ADD CONSTRAINT "trifecta_rounds_options_check"
  CHECK (jsonb_typeof("options") = 'array' AND jsonb_array_length("options") = 7);

-- 回答は、0〜6の番号が3つで、重複なし
ALTER TABLE "trifecta_picks" ADD CONSTRAINT "trifecta_picks_picks_check"
  CHECK (
    cardinality("picks") = 3
    AND "picks" <@ ARRAY[0, 1, 2, 3, 4, 5, 6]
    AND "picks"[1] <> "picks"[2]
    AND "picks"[1] <> "picks"[3]
    AND "picks"[2] <> "picks"[3]
  );
