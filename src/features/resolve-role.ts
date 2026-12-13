/**
 * 特殊機能で、ユーザーがどの役割になるかを決めるルール。
 * DBに触れない処理だけを分けて、DBなしでテストできるようにしている。
 */
import { NONE_ROLE, type SpecialFeature } from "./registry";

/** 役割を決めるための材料。 */
type RoleSources = {
  /** アプリ全体の管理者かどうか。 */
  isAdmin: boolean;
  /** そのユーザーに割り当てた役割(`user_feature_roles`)。行が無ければ undefined。 */
  userRole?: string;
  /** その機能の既定の役割(`feature_settings`)。行が無ければ undefined。 */
  defaultRole?: string;
};

/**
 * 実際に使う役割を決める。使えない場合は null を返す。
 * 優先順は、Admin → 個別の役割 → 既定の役割。
 */
export function resolveRole(
  feature: SpecialFeature,
  { isAdmin, userRole, defaultRole }: RoleSources,
): string | null {
  if (isAdmin) {
    return feature.roles.at(-1) ?? null;
  }

  // 定義から削除した役割がDBに残っていても、行が無いものとして扱う
  const role = [userRole, defaultRole].find(
    (candidate) =>
      candidate !== undefined && feature.roles.includes(candidate),
  );

  // どちらも無い場合は、意図せず公開しないように、使えない扱いにする
  return role === undefined || role === NONE_ROLE ? null : role;
}
