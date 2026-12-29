/**
 * trifecta の入口(`/trifecta`)。テーブル名を入力して、テーブルを作る、または参加する。
 */
import { JoinForm } from "@/components/game/join-form";
import { requireTrifectaUser } from "@/features/trifecta/require-trifecta-user";
import { Screen } from "./_components/ui";
import { joinTable } from "./actions";

/** 参加リンクから来て、参加できなかったときに表示する理由。`join` は、リンクの処理が付ける値。 */
const JOIN_ERRORS: Record<string, string> = {
  full: "このテーブルは満員のため、参加できませんでした",
  notfound: "参加リンクのテーブルが見つかりませんでした",
};

/**
 * テーブル名の入力画面を表示する。権限の確認は、サーバー側で行う。
 */
export default async function TrifectaEntryPage({
  searchParams,
}: PageProps<"/trifecta">) {
  await requireTrifectaUser();
  const { join } = await searchParams;
  const joinError = typeof join === "string" ? JOIN_ERRORS[join] : undefined;

  return (
    <Screen>
      <div className="pt-14 text-center">
        <p className="text-xs tracking-[0.35em] text-tf-muted">
          GUESS THE TOP 3
        </p>
        <h1 className="tf-title mt-3 text-5xl font-black tracking-[0.12em]">
          TRIFECTA
        </h1>
        <p className="mt-3 text-sm text-tf-muted">
          オーナーの価値観を、当てよう
        </p>
      </div>
      {joinError && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-tf-text"
        >
          ⚠ {joinError}
        </p>
      )}
      <JoinForm basePath="/trifecta" join={joinTable} />
    </Screen>
  );
}
