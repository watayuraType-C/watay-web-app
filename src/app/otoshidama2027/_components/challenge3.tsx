/**
 * 挑戦3(2026年の流行語)の画面の中身。ランキング、ヒント、回答欄を表示する。
 * 答えと暗証番号はブラウザに送らないように、判定はすべて Server Action で行う。
 */
"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import type { Hint } from "@/features/otoshidama2027/challenge3";
import { answerChallenge3, getAllHints, openHint } from "../actions";
import { burstFrom, vibrate } from "./effects";
import { RankingBoard } from "./ranking-board";
import { PRIMARY_BUTTON, SUB_BUTTON } from "./screen";
import { SeatResults, SolvedCard } from "./seat-answers";
import { WrongAnswer } from "./wrong-answer";

/** 入力欄の見た目。小さい文字だと、iPhone が入力時に画面を拡大するので、大きめにする。 */
const INPUT =
  "w-full rounded-xl border-4 border-amber-300 bg-white px-4 py-3 text-center text-2xl font-bold text-red-950 shadow-lg focus:ring-4 focus:ring-amber-200 focus:outline-none";

/** ヒントを順位ごとに表示する。出た瞬間に、金の粒をはじけさせる。 */
function HintCard({ hint }: { hint: Hint }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    vibrate([40, 40, 120]);
    burstFrom(ref.current, { count: 50, kind: "mix" });
  }, []);

  return (
    <p
      ref={ref}
      className="oto-washi animate-[bear-pop_0.45s_ease-out] px-6 py-4"
    >
      <span className="oto-display block text-base text-red-700">
        {hint.rank}位のヒント
      </span>
      <span className="text-lg font-bold">{hint.text}</span>
    </p>
  );
}

/** 参加者用。部屋で見つけた暗証番号を入れると、自分の画面にだけヒントが出る。 */
function PinForm() {
  const [pin, setPin] = useState("");
  const [state, action, pending] = useActionState(openHint, {
    hint: null,
    wrong: false,
  });

  if (state.hint) return <HintCard hint={state.hint} />;
  return (
    <form
      action={action}
      className="oto-panel flex w-full max-w-sm flex-col items-center gap-3 px-5 py-5"
    >
      <label htmlFor="pin" className="oto-display text-lg text-amber-200">
        🔒 ヒントの暗証番号
      </label>
      <input
        id="pin"
        name="pin"
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        required
        value={pin}
        onChange={(event) => setPin(event.target.value)}
        className={`${INPUT} max-w-40 tracking-[0.3em]`}
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-full border-2 border-amber-200 bg-red-700 px-6 py-2 font-bold disabled:opacity-60"
      >
        ヒントを見る
      </button>
      {state.wrong && <p role="alert">暗証番号がちがいます</p>}
    </form>
  );
}

/** 主催者用。画面をテレビに映しているので、ボタンを押したときだけ、全部のヒントを出す。 */
function HostHints() {
  const [hints, setHints] = useState<Hint[] | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (hints) {
            setHints(null);
            return;
          }
          startTransition(async () => setHints(await getAllHints()));
        }}
        className={SUB_BUTTON}
      >
        {hints ? "ヒントを隠す" : "ヒントを全部見る(主催者用)"}
      </button>
      {hints?.map((hint) => (
        <HintCard key={hint.rank} hint={hint} />
      ))}
    </div>
  );
}

/** ランキングと、ヒント(役割で出し分ける)、回答欄(主催者には3人の結果)を表示する。 */
export function Challenge3({
  isHost,
  isSolved,
  solved,
}: {
  isHost: boolean;
  /** 自分が正解済みか。 */
  isSolved: boolean;
  /** 正解した人の席。 */
  solved: readonly string[];
}) {
  const [answer, setAnswer] = useState("");
  const [state, action, pending] = useActionState(answerChallenge3, {
    wrong: false,
  });

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-6">
      <RankingBoard />
      {isHost ? <HostHints /> : <PinForm />}
      {isHost ? (
        <SeatResults no={3} solved={solved} />
      ) : isSolved ? (
        <SolvedCard solved={solved} />
      ) : (
        <form
          action={action}
          className="flex w-full flex-col items-center gap-3"
        >
          <label
            htmlFor="answer"
            className="oto-display text-2xl text-amber-200"
          >
            回答
          </label>
          <input
            id="answer"
            name="answer"
            autoComplete="off"
            maxLength={20}
            required
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            className={`${INPUT} max-w-xs`}
          />
          <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
            回答する
          </button>
          <WrongAnswer attempt={state} />
        </form>
      )}
    </div>
  );
}
