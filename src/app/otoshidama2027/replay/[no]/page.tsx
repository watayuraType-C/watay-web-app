/**
 * 1人用のゲームの画面(`/otoshidama2027/replay/1`〜`6`)。
 * 遊んでいる途中で描き直されないように、本番の挑戦のような自動更新は置かない。
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { findChallenge } from "@/features/otoshidama2027/challenges";
import { requireReplay } from "@/features/otoshidama2027/require-replay";
import { Screen } from "../../_components/screen";
import { ReplayGame } from "../_components/replay-game";

/** 番号のゲームを表示する。 */
export default async function ReplayGamePage({
  params,
}: PageProps<"/otoshidama2027/replay/[no]">) {
  await requireReplay();
  const challenge = findChallenge(Number((await params).no));
  if (!challenge) notFound();

  return (
    <Screen compact sky={2}>
      <h1 className="text-2xl sm:text-4xl">
        <span className="oto-gold">{challenge.title}</span>
      </h1>
      <ReplayGame no={challenge.no} />
      <Link href="/otoshidama2027/replay" className="underline">
        ほかのゲームを選ぶ
      </Link>
    </Screen>
  );
}
