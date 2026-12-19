/**
 * trifecta の入口(`/trifecta`)。テーブル名を入力して、テーブルを作る、または参加する。
 */
import { requireTrifectaUser } from "@/features/trifecta/require-trifecta-user";
import { JoinForm } from "./_components/join-form";
import { Screen } from "./_components/ui";

/** 参加リンクから来て、参加できなかったときに表示する理由。`join` は、リンクの処理が付ける値。 */
const JOIN_ERRORS: Record<string, string> = {
  full: "このテーブルは満員のため、参加できませんでした",
  notfound: "参加リンクのテーブルが見つかりませんでした",
};

/**
 * テーブル名の入力画面を表示する。権限の確認は、サーバー側で行う。
 * 大きな題字は、ヘッダーのロゴと重なるので置かず、キャッチコピーだけを出す。
 */
export default async function TrifectaEntryPage({
  searchParams,
}: PageProps<"/trifecta">) {
  await requireTrifectaUser();
  const { join } = await searchParams;
  const joinError = typeof join === "string" ? JOIN_ERRORS[join] : undefined;

  return (
    <Screen>
      <div className="pt-16 text-center">
        <p className="text-xs tracking-[0.35em] text-tf-muted">
          GUESS THE TOP 3
        </p>
        <p className="mt-3 text-lg font-bold">オーナーの価値観を、当てよう</p>
      </div>
      {joinError && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-tf-text"
        >
          ⚠ {joinError}
        </p>
      )}
      <JoinForm />
    </Screen>
  );
}
