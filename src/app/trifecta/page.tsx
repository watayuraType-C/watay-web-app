/**
 * trifecta の入口(`/trifecta`)。テーブル名を入力して、テーブルを作る、または参加する。
 */
import { requireTrifectaUser } from "@/features/trifecta/require-trifecta-user";
import { JoinForm } from "./_components/join-form";
import { Screen } from "./_components/ui";

/**
 * テーブル名の入力画面を表示する。権限の確認は、サーバー側で行う。
 */
export default async function TrifectaEntryPage() {
  await requireTrifectaUser();

  return (
    <Screen>
      <div className="pt-20 text-center">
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
      <JoinForm />
    </Screen>
  );
}
