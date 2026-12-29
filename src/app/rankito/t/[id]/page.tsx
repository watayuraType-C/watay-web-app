/**
 * ゲーム画面(`/rankito/t/<テーブルID>`)。
 * メンバーだけが開ける。段階ごとの中身の切り替えは、クライアント側の GameScreen が行う。
 */
import { redirect } from "next/navigation";
import { isTableMember } from "@/features/rankito/repository";
import { requireRankitoUser } from "@/features/rankito/require-rankito-user";
import { idSchema } from "@/features/game/schema";
import { GameScreen } from "../../_components/game-screen";

/**
 * ログイン・機能の権限・テーブルのメンバーであることを確かめてから、ゲーム画面を表示する。
 * メンバーでない人は、URLだけでは入れないように、入口へ戻す。
 */
export default async function RankitoTablePage({
  params,
}: PageProps<"/rankito/t/[id]">) {
  const user = await requireRankitoUser();
  const id = idSchema.safeParse((await params).id);
  if (!id.success || !(await isTableMember(user.id, id.data))) {
    redirect("/rankito");
  }

  return <GameScreen tableId={id.data} />;
}
