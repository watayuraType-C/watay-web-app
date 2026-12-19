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
      <h1 className="pt-12 text-center text-4xl font-black tracking-widest">
        TRIFECTA
      </h1>
      <p className="mt-2 text-center text-sm text-slate-400">
        オーナーの価値観を、当てよう
      </p>
      <JoinForm />
    </Screen>
  );
}
