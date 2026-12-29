-- CreateTable
CREATE TABLE "rankito_tables" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "admin_user_id" TEXT NOT NULL,
    "phase" TEXT NOT NULL DEFAULT 'WAITING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rankito_tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rankito_members" (
    "table_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rankito_members_pkey" PRIMARY KEY ("table_id","user_id")
);

-- CreateTable
CREATE TABLE "rankito_rounds" (
    "id" TEXT NOT NULL,
    "table_id" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "topic" TEXT NOT NULL,
    "low_label" TEXT NOT NULL,
    "high_label" TEXT NOT NULL,
    "theme" TEXT NOT NULL DEFAULT 'sky',
    "ordered_user_ids" TEXT[],
    "revealed_count" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rankito_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rankito_cards" (
    "round_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "hint" TEXT,
    "point" INTEGER,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rankito_cards_pkey" PRIMARY KEY ("round_id","user_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "rankito_tables_name_key" ON "rankito_tables"("name");

-- CreateIndex
CREATE INDEX "rankito_members_user_id_idx" ON "rankito_members"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "rankito_rounds_table_id_seq_key" ON "rankito_rounds"("table_id", "seq");

-- CreateIndex
CREATE INDEX "rankito_cards_user_id_idx" ON "rankito_cards"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "rankito_cards_round_id_number_key" ON "rankito_cards"("round_id", "number");

-- AddForeignKey
ALTER TABLE "rankito_tables" ADD CONSTRAINT "rankito_tables_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rankito_members" ADD CONSTRAINT "rankito_members_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "rankito_tables"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rankito_members" ADD CONSTRAINT "rankito_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rankito_rounds" ADD CONSTRAINT "rankito_rounds_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "rankito_tables"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rankito_cards" ADD CONSTRAINT "rankito_cards_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "rankito_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rankito_cards" ADD CONSTRAINT "rankito_cards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Prisma のスキーマでは書けない制約。アプリ側の検証をすり抜けた不正な値を、DBでも拒否する(二重の安全装置)

-- 数字は、1〜100
ALTER TABLE "rankito_cards" ADD CONSTRAINT "rankito_cards_number_check"
  CHECK ("number" BETWEEN 1 AND 100);

-- 点は、0か1
ALTER TABLE "rankito_cards" ADD CONSTRAINT "rankito_cards_point_check"
  CHECK ("point" IN (0, 1));
