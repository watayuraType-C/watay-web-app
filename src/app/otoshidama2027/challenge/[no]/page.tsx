/**
 * 挑戦の画面(`/otoshidama2027/challenge/1`〜`5`)。
 * 挑戦の中身はこれから決めるので、今は「クリア」ボタンだけを置く。
 */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  challengeStatus,
  findChallenge,
} from "@/features/otoshidama2027/challenges";
import { getClearedSet } from "@/features/otoshidama2027/repository";
import { requireOtoshidamaRole } from "@/features/otoshidama2027/require-user";
import { clearChallenge } from "../../actions";
import { AutoRefresh } from "../../_components/auto-refresh";
import { PRIMARY_BUTTON, Screen } from "../../_components/screen";

/** 挑戦を表示する。まだ開いていない挑戦は、URLを直接開いても map へ戻す。 */
export default async function ChallengePage({
  params,
}: PageProps<"/otoshidama2027/challenge/[no]">) {
  await requireOtoshidamaRole();
  const challenge = findChallenge(Number((await params).no));
  if (!challenge) {
    notFound();
  }
  const status = challengeStatus(challenge.no, await getClearedSet());
  if (status === "locked") {
    redirect("/otoshidama2027/map");
  }

  return (
    <Screen>
      <AutoRefresh />
      <p className="text-sm font-bold tracking-[0.3em] text-amber-200">
        挑戦 {challenge.no}
      </p>
      <h1 className="text-4xl font-black text-amber-300">{challenge.title}</h1>
      {status === "cleared" && (
        <p role="status">この挑戦はクリア済みです。もう一度挑戦できます。</p>
      )}
      <p className="text-sm">(挑戦の中身は準備中です)</p>
      <form
        action={clearChallenge.bind(null, challenge.no)}
        className="flex w-full justify-center"
      >
        <button type="submit" className={PRIMARY_BUTTON}>
          クリア
        </button>
      </form>
      <Link href="/otoshidama2027/map" className="underline">
        map へ戻る
      </Link>
    </Screen>
  );
}
