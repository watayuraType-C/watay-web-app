/**
 * 1人用の「もう一度遊ぶ」を開いてよいかの確認。ページと Server Action の両方から使う。
 */
import { redirect } from "next/navigation";
import { canReplay } from "./replay";
import { getClearedSet } from "./repository";
import { HOST_ROLE, requireOtoshidamaRole } from "./require-user";

/** ログインと役割を確認し、まだ遊べない人は map へ送る。URLを直接開いた場合も、ここで止める。 */
export async function requireReplay(): Promise<void> {
  const role = await requireOtoshidamaRole();
  if (!canReplay(role === HOST_ROLE, await getClearedSet())) {
    redirect("/otoshidama2027/map");
  }
}
