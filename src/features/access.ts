/**
 * 機能を使えるかの判定。ページ・Server Action・API は、ここの関数で確認する。
 * DBから材料を読み込み、ルール(resolve-role.ts)に当てはめる。
 */
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { FEATURES, type Feature, type SpecialFeature } from "./registry";
import { resolveRole } from "./resolve-role";

/** ログイン中のユーザー。 */
type CurrentUser = Session["user"];

/**
 * 特殊機能で、そのユーザーが持つ役割を返す。使えない場合は null。
 */
export async function getFeatureRole(
  user: CurrentUser,
  feature: SpecialFeature,
): Promise<string | null> {
  const [userRow, setting] = await Promise.all([
    prisma.userFeatureRole.findUnique({
      where: {
        userId_featureKey: { userId: user.id, featureKey: feature.key },
      },
    }),
    prisma.featureSetting.findUnique({ where: { featureKey: feature.key } }),
  ]);

  return resolveRole(feature, {
    isAdmin: user.role === "ADMIN",
    userRole: userRow?.role,
    defaultRole: setting?.defaultRole,
  });
}

/**
 * そのユーザーが使える機能の一覧を返す。使えない機能のリンクを、表示しないために使う。
 */
export async function listUsableFeatures(
  user: CurrentUser,
): Promise<Feature[]> {
  const usable = await Promise.all(
    FEATURES.map(
      async (feature) =>
        feature.kind === "basic" ||
        (await getFeatureRole(user, feature)) !== null,
    ),
  );
  return FEATURES.filter((_, index) => usable[index]);
}
