-- CreateTable
CREATE TABLE "ramen_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "place_id" TEXT NOT NULL,
    "dish_name" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "taste" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ramen_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ramen_logs_user_id_created_at_idx" ON "ramen_logs"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "ramen_logs_user_id_place_id_idx" ON "ramen_logs"("user_id", "place_id");

-- AddForeignKey
ALTER TABLE "ramen_logs" ADD CONSTRAINT "ramen_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
