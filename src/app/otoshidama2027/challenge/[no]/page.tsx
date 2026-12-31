/**
 * 挑戦の画面(`/otoshidama2027/challenge/1`〜`5`)。
 * 番号ごとに、中身の部品を切り替える。
 */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CHALLENGE2_NO } from "@/features/otoshidama2027/bear";
import { getBearState } from "@/features/otoshidama2027/bear-repository";
import { CHALLENGE5_NO } from "@/features/otoshidama2027/chase";
import { getChaseState } from "@/features/otoshidama2027/chase-repository";
import { CHALLENGE1_NO } from "@/features/otoshidama2027/challenge1";
import { CHALLENGE3_NO } from "@/features/otoshidama2027/challenge3";
import {
  challengeStatus,
  findChallenge,
} from "@/features/otoshidama2027/challenges";
import { getClearedSet } from "@/features/otoshidama2027/repository";
import {
  HOST_ROLE,
  requireOtoshidamaRole,
} from "@/features/otoshidama2027/require-user";
import {
  CHALLENGE4_NO,
  isRoundCleared,
  isSeat,
} from "@/features/otoshidama2027/timer";
import {
  getDifficulty,
  getRound,
} from "@/features/otoshidama2027/timer-repository";
import { AutoRefresh } from "../../_components/auto-refresh";
import { BearGame } from "../../_components/bear-game";
import { Challenge1 } from "../../_components/challenge1";
import { Challenge3 } from "../../_components/challenge3";
import { ChaseGame } from "../../_components/chase-game";
import { TimerHost } from "../../_components/timer-host";
import { TimerPlayer } from "../../_components/timer-player";
import { Screen } from "../../_components/screen";

/** 挑戦を表示する。まだ開いていない挑戦は、URLを直接開いても map へ戻す。 */
export default async function ChallengePage({
  params,
}: PageProps<"/otoshidama2027/challenge/[no]">) {
  const role = await requireOtoshidamaRole();
  const challenge = findChallenge(Number((await params).no));
  if (!challenge) {
    notFound();
  }
  const status = challengeStatus(challenge.no, await getClearedSet());
  if (status === "locked") {
    redirect("/otoshidama2027/map");
  }

  // 挑戦4を開いたときだけ、今の回を読む(回がまだなければ、ここで作られる)
  const seats = challenge.no === CHALLENGE4_NO ? await getRound() : null;
  const mySeat = isSeat(role)
    ? seats?.find((state) => state.seat === role)
    : undefined;

  const isBear = challenge.no === CHALLENGE2_NO;
  const isCompact = isBear || challenge.no === CHALLENGE5_NO;

  return (
    // 挑戦2と5は、ボタンや舞台をスクロールせずに見せたいので、見出しを省いて余白を詰める
    <Screen compact={isCompact}>
      <AutoRefresh />
      {isCompact ? (
        <h1 className="sr-only">{challenge.title}</h1>
      ) : (
        <>
          <p className="text-sm font-bold tracking-[0.3em] text-amber-200">
            挑戦 {challenge.no}
          </p>
          <h1 className="text-4xl font-black text-amber-300">
            {challenge.title}
          </h1>
          {status === "cleared" && (
            <p role="status">
              この挑戦はクリア済みです。もう一度挑戦できます。
            </p>
          )}
        </>
      )}
      {challenge.no === CHALLENGE1_NO ? (
        <Challenge1 isHost={role === HOST_ROLE} />
      ) : isBear ? (
        <BearGame
          initial={await getBearState()}
          seat={isSeat(role) ? role : null}
          isHost={role === HOST_ROLE}
        />
      ) : challenge.no === CHALLENGE3_NO ? (
        <Challenge3 isHost={role === HOST_ROLE} />
      ) : seats ? (
        <>
          {isRoundCleared(seats) && (
            <p role="status" className="text-3xl font-black text-amber-300">
              3人全員成功!
            </p>
          )}
          {mySeat ? (
            // 再挑戦で回が変わったら、画面の中の状態を作り直す
            <TimerPlayer key={mySeat.roundId} state={mySeat} />
          ) : (
            <TimerHost seats={seats} nextDifficulty={await getDifficulty()} />
          )}
        </>
      ) : challenge.no === CHALLENGE5_NO ? (
        <ChaseGame
          initial={await getChaseState()}
          seat={isSeat(role) ? role : null}
          isHost={role === HOST_ROLE}
        />
      ) : null}
      <Link href="/otoshidama2027/map" className="underline">
        map へ戻る
      </Link>
    </Screen>
  );
}
