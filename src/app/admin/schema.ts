/**
 * 管理画面から送られた値の検査。
 * Server Action はブラウザから直接呼び出せるので、画面の選択肢にある値だとは限らないため。
 */
import { z } from "zod";
import { SPECIAL_FEATURES } from "@/features/registry";

/**
 * 役割の変更内容。`role` が空文字の場合は、設定の削除(既定に従う・未設定)を表す。
 * 機能と、その機能に定義された役割の組み合わせだけを通す。
 */
export const roleChangeSchema = z
  .object({ featureKey: z.string(), role: z.string() })
  .refine(({ featureKey, role }) => {
    const feature = SPECIAL_FEATURES.find((item) => item.key === featureKey);
    return (
      feature !== undefined && (role === "" || feature.roles.includes(role))
    );
  }, "機能と役割の組み合わせが、正しくありません");
