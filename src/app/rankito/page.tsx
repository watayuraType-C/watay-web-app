/**
 * rankito の入口(`/rankito`)。テーブル名を入力して、テーブルを作る、または参加する。
 */
import { JoinForm } from "@/components/game/join-form";
import { requireRankitoUser } from "@/features/rankito/require-rankito-user";
import { Logo } from "./_components/logo";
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
export default async function RankitoEntryPage({
  searchParams,
}: PageProps<"/rankito">) {
  await requireRankitoUser();
  const { join } = await searchParams;
  const joinError = typeof join === "string" ? JOIN_ERRORS[join] : undefined;

  return (
    <Screen>
      <div className="pt-14 text-center">
        <p className="text-xs tracking-[0.35em] text-tf-muted">
          TELL IT. RANK IT.
        </p>
        <h1 className="mt-5 flex justify-center">
          <span className="sr-only">RANKITO</span>
          <Logo size="large" />
        </h1>
        <p className="mt-5 text-sm font-bold text-tf-muted">
          数字を言わずに、たとえて並べよう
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
      <JoinForm basePath="/rankito" join={joinTable} />
    </Screen>
  );
}
