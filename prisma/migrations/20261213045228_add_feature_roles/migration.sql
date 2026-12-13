-- CreateTable
CREATE TABLE "feature_settings" (
    "feature_key" TEXT NOT NULL,
    "default_role" TEXT NOT NULL,
    "updated_by" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feature_settings_pkey" PRIMARY KEY ("feature_key")
);

-- CreateTable
CREATE TABLE "user_feature_roles" (
    "user_id" TEXT NOT NULL,
    "feature_key" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "granted_by" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_feature_roles_pkey" PRIMARY KEY ("user_id","feature_key")
);

-- AddForeignKey
ALTER TABLE "user_feature_roles" ADD CONSTRAINT "user_feature_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
