/**
 * 挑戦の画面(`/otoshidama2027/challenge/1`〜`6`)。
 * 番号ごとに、中身の部品を切り替える。
 */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CHALLENGE2_NO } from "@/features/otoshidama2027/bear";
import { getBearState } from "@/features/otoshidama2027/bear-repository";
import { CHALLENGE6_NO } from "@/features/otoshidama2027/chase";
import { getChaseState } from "@/features/otoshidama2027/chase-repository";
import { CHALLENGE1_NO } from "@/features/otoshidama2027/challenge1";
import { CHALLENGE3_NO } from "@/features/otoshidama2027/challenge3";
import {
  challengeStatus,
  findChallenge,
} from "@/features/otoshidama2027/challenges";
import { CHALLENGE5_NO, quizCounts } from "@/features/otoshidama2027/quiz";
import { quizTitle } from "@/features/otoshidama2027/quiz-answers";
import { getQuizSolved } from "@/features/otoshidama2027/quiz-repository";
import { getClearedSet } from "@/features/otoshidama2027/repository";
import { isPerSeat } from "@/features/otoshidama2027/seat-clears";
import { getSeatClears } from "@/features/otoshidama2027/seat-clears-repository";
import {
  HOST_ROLE,
  requireOtoshidamaRole,
} from "@/features/otoshidama2027/require-user";
import { STAGES } from "@/features/otoshidama2027/story";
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
import type { Sky } from "../../_components/backdrop";
import { BearGame } from "../../_components/bear-game";
import { ClearWatcher } from "../../_components/celebration";
import { Challenge1 } from "../../_components/challenge1";
import { Challenge3 } from "../../_components/challenge3";
import { ChapterCard } from "../../_components/chapter-card";
import { ChaseGame } from "../../_components/chase-game";
import { ForceClearButton } from "../../_components/force-clear-button";
import { QuizHost } from "../../_components/quiz-host";
import { QuizPlayer } from "../../_components/quiz-player";
import { TimerHost } from "../../_components/timer-host";
import { TimerPlayer } from "../../_components/timer-player";
import { Guide } from "../../_components/guide";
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

  // 挑戦5を開いたときだけ、正解の記録を読む
  const solved = challenge.no === CHALLENGE5_NO ? await getQuizSolved() : null;

  // 挑戦1と3を開いたときだけ、正解した人を読む
  const seatClears = isPerSeat(challenge.no)
    ? await getSeatClears(challenge.no)
    : [];
  const perSeat = {
    isHost: role === HOST_ROLE,
    isSolved: seatClears.includes(role),
    solved: seatClears,
  };

  const isBear = challenge.no === CHALLENGE2_NO;
  const isCompact = isBear || challenge.no === CHALLENGE6_NO;
  const isHost = role === HOST_ROLE;
  const stage = STAGES[challenge.no - 1];

  return (
    // 挑戦2と6は、ボタンや舞台をスクロールせずに見せたいので、見出しを省いて余白を詰める
    <Screen compact={isCompact} sky={(challenge.no - 1) as Sky}>
      <AutoRefresh />
      <ChapterCard stage={stage} title={challenge.title} />
      {/* 挑戦2と6には、逃げられる場面や捕まえる場面があるので、そちらで祝う */}
      {!isCompact && (
        <ClearWatcher
          no={challenge.no}
          cleared={status === "cleared"}
          isHost={isHost}
        />
      )}
      {isCompact ? (
        <h1 className="sr-only">{challenge.title}</h1>
      ) : (
        <>
          <div>
            <p className="oto-brush text-xl text-amber-200 sm:text-2xl">
              {stage.chapter} {stage.place}
            </p>
            <h1 className="text-[clamp(1.7rem,7.6vw,3.2rem)] leading-tight">
              <span className="oto-gold">{challenge.title}</span>
            </h1>
          </div>
          {/* 挑戦4の時計や、挑戦5のテレビの絵は1画面に収めたいので、あらすじは章の題名だけで見せる */}
          {!seats && !(solved && !isSeat(role)) && <Guide text={stage.lead} />}
          {status === "cleared" && (
            <p role="status">この挑戦はクリア済みです。</p>
          )}
        </>
      )}
      {challenge.no === CHALLENGE1_NO ? (
        <Challenge1 {...perSeat} />
      ) : isBear ? (
        <BearGame
          initial={await getBearState()}
          seat={isSeat(role) ? role : null}
          isHost={isHost}
        />
      ) : challenge.no === CHALLENGE3_NO ? (
        <Challenge3 {...perSeat} />
      ) : seats ? (
        <>
          {isRoundCleared(seats) && (
            <p role="status" className="oto-display text-4xl text-amber-300">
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
      ) : solved ? (
        isSeat(role) ? (
          <QuizPlayer
            // 題名は、本人が正解した問題の分だけをブラウザに送る
            solved={solved
              .filter((item) => item.seat === role)
              .map(({ questionNo }) => ({
                no: questionNo,
                title: quizTitle(questionNo),
              }))}
          />
        ) : (
          <QuizHost counts={quizCounts(solved)} isHost={isHost} />
        )
      ) : challenge.no === CHALLENGE6_NO ? (
        <ChaseGame
          initial={await getChaseState()}
          seat={isSeat(role) ? role : null}
          isHost={isHost}
        />
      ) : null}
      {isHost && status === "open" && <ForceClearButton no={challenge.no} />}
      <Link href="/otoshidama2027/map" className="underline">
        map へ戻る
      </Link>
    </Screen>
  );
}
