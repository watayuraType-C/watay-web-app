/**
 * 管理画面の Server Action(画面の操作から呼ぶ、サーバー側の関数)。役割を保存する。
 */
"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "./require-admin";
import { roleChangeSchema } from "./schema";

/**
 * 機能の既定の役割を保存する。`role` が空文字なら、未設定に戻す。
 */
export async function setDefaultRole(featureKey: string, role: string) {
  // Server Action は画面を通さず呼べるので、ページとは別に、ここでも確認する
  const admin = await requireAdmin();
  const input = roleChangeSchema.parse({ featureKey, role });

  if (input.role === "") {
    // delete と違い、行が無くてもエラーにならない
    await prisma.featureSetting.deleteMany({
      where: { featureKey: input.featureKey },
    });
  } else {
    await prisma.featureSetting.upsert({
      where: { featureKey: input.featureKey },
      create: {
        featureKey: input.featureKey,
        defaultRole: input.role,
        updatedBy: admin.id,
      },
      update: { defaultRole: input.role, updatedBy: admin.id },
    });
  }

  revalidatePath("/admin");
}

/**
 * ユーザーの役割を保存する。`role` が空文字なら、行を削除して、既定に従わせる。
 */
export async function setUserRole(
  userId: string,
  featureKey: string,
  role: string,
) {
  const admin = await requireAdmin();
  const input = roleChangeSchema.parse({ featureKey, role });

  if (input.role === "") {
    await prisma.userFeatureRole.deleteMany({
      where: { userId, featureKey: input.featureKey },
    });
  } else {
    await prisma.userFeatureRole.upsert({
      where: {
        userId_featureKey: { userId, featureKey: input.featureKey },
      },
      create: {
        userId,
        featureKey: input.featureKey,
        role: input.role,
        grantedBy: admin.id,
      },
      update: { role: input.role, grantedBy: admin.id },
    });
  }

  revalidatePath("/admin");
}
