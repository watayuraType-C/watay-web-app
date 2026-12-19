/**
 * ゲーム画面(`/trifecta/t/<テーブルID>`)。
 * メンバーだけが開ける。段階ごとの中身の切り替えは、クライアント側の GameScreen が行う。
 */
import { redirect } from "next/navigation";
import { isTableMember } from "@/features/trifecta/repository";
import { requireTrifectaUser } from "@/features/trifecta/require-trifecta-user";
import { idSchema } from "@/features/trifecta/schema";
import { GameScreen } from "../../_components/game-screen";

/**
 * ログイン・機能の権限・テーブルのメンバーであることを確かめてから、ゲーム画面を表示する。
 * メンバーでない人は、URLだけでは入れないように、入口へ戻す。
 */
export default async function TrifectaTablePage({
  params,
}: PageProps<"/trifecta/t/[id]">) {
  const user = await requireTrifectaUser();
  const id = idSchema.safeParse((await params).id);
  if (!id.success || !(await isTableMember(user.id, id.data))) {
    redirect("/trifecta");
  }

  return <GameScreen tableId={id.data} />;
}
