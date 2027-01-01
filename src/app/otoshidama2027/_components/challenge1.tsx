/**
 * 挑戦1(不思議な数式)の画面の中身。参加者には問題の式と回答欄、主催者にはヒントと3人の結果を表示する。
 * 答えはブラウザに送らないように、判定は Server Action で行う。
 */
"use client";

import { useActionState, useState, useTransition } from "react";
import { answerChallenge1, getChallenge1Hints } from "../actions";
import { PRIMARY_BUTTON, SUB_BUTTON } from "./screen";
import { SeatResults, SolvedCard } from "./seat-answers";
import { WrongAnswer } from "./wrong-answer";

/** 問題の式。`right` が無い行が、当てる行。 */
const EQUATIONS = [
  { left: "1", add: "1", right: "もく" },
  { left: "2", add: "1", right: "にち" },
  { left: "3", add: "1", right: "にち" },
  { left: "12", add: "31", right: null },
] as const;

/** 問題の式を表示する。1人用の「もう一度遊ぶ」でも使う。 */
export function Equations() {
  return (
    <section className="oto-washi oto-in relative w-full px-4 py-7 [--i:2]">
      {/* 犯人が残した暗号だと分かるように、札に判子を押す */}
      <span
        aria-hidden="true"
        className="oto-display absolute -top-4 right-4 rotate-6 rounded-lg border-4 border-red-600 bg-[#fdf3dc] px-3 py-1 text-lg text-red-600"
      >
        クマの暗号
      </span>
      <h2 className="oto-display text-xl sm:text-3xl">
        2026年のルールで、
        <span className="block">？に入るひらがな2文字は？</span>
      </h2>
      <ul className="mx-auto mt-5 flex max-w-xs flex-col gap-3 text-3xl font-black">
        {EQUATIONS.map((row, i) => (
          // 「+」と「=」の位置が縦にそろうように、列の幅を決めておく
          <li
            key={`${row.left}-${row.add}`}
            className="oto-in grid grid-cols-[1fr_auto_1fr_auto_2fr] items-center gap-2"
            style={{ ["--i" as string]: i * 3 + 5 }}
          >
            <span className="rounded-lg bg-red-700 py-1 text-amber-100 shadow-[0_3px_0_#5b0a18]">
              {row.left}
            </span>
            <span>＋</span>
            <span className="rounded-lg bg-red-700 py-1 text-amber-100 shadow-[0_3px_0_#5b0a18]">
              {row.add}
            </span>
            <span>＝</span>
            {row.right ?? (
              <span className="oto-pulse rounded-xl border-4 border-rose-500 bg-rose-100 py-1 text-rose-600 shadow-[0_0_24px_rgb(244_63_94/0.6)]">
                ？
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 主催者用。押すたびにヒントを1つ増やし、全部出した後は隠す。 */
function HostHints() {
  const [hints, setHints] = useState<readonly string[]>([]);
  const [count, setCount] = useState(0);
  const [pending, startTransition] = useTransition();
  const allShown = count > 0 && count === hints.length;

  const next = () => {
    if (allShown) return setCount(0);
    startTransition(async () => {
      if (hints.length === 0) setHints(await getChallenge1Hints());
      setCount((value) => value + 1);
    });
  };

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={next}
        className={SUB_BUTTON}
      >
        {allShown ? "ヒントを隠す" : `ヒント${count + 1}を出す(主催者用)`}
      </button>
      {hints.slice(0, count).map((hint) => (
        <p
          key={hint}
          className="oto-washi animate-[bear-pop_0.4s_ease-out] px-5 py-3 text-lg font-bold"
        >
          {hint}
        </p>
      ))}
    </div>
  );
}

/** 問題の式と、回答欄(主催者には3人の結果)を表示する。 */
export function Challenge1({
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
  const [state, action, pending] = useActionState(answerChallenge1, {
    wrong: false,
  });

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-6">
      <Equations />
      {isHost && <HostHints />}
      {isHost ? (
        <SeatResults no={1} solved={solved} />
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
            maxLength={10}
            required
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            // 小さい文字だと、iPhone が入力時に画面を拡大するので、大きめにする
            className="w-full max-w-xs rounded-xl border-4 border-amber-300 bg-white px-4 py-3 text-center text-2xl font-bold text-red-950 shadow-lg focus:ring-4 focus:ring-amber-200 focus:outline-none"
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
