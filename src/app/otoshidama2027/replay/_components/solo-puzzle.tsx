/**
 * 1人用の、合言葉を答えるゲーム(挑戦1と3)。答えはブラウザに送らず、Server Action で判定する。
 */
"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Equations } from "../../_components/challenge1";
import { celebrate, vibrate } from "../../_components/effects";
import { RankingBoard } from "../../_components/ranking-board";
import { PRIMARY_BUTTON, SUB_BUTTON } from "../../_components/screen";
import { WrongAnswer } from "../../_components/wrong-answer";
import { checkPuzzle, getPuzzleHints } from "../actions";

/** ヒントを、押したときだけ読み込んで表示する。 */
function Hints({ no }: { no: number }) {
  const [hints, setHints] = useState<string[] | null>(null);
  const [pending, startTransition] = useTransition();

  if (hints) {
    return (
      <ul className="oto-washi flex max-w-md flex-col gap-2 px-5 py-3 font-bold">
        {hints.map((hint) => (
          <li key={hint}>{hint}</li>
        ))}
      </ul>
    );
  }
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => setHints(await getPuzzleHints(no)))
      }
      className={SUB_BUTTON}
    >
      ヒントを見る
    </button>
  );
}

/** 問題と回答欄を表示する。 */
export function SoloPuzzle({ no }: { no: 1 | 3 }) {
  const [answer, setAnswer] = useState("");
  const [state, action, pending] = useActionState(checkPuzzle.bind(null, no), {
    wrong: false,
    title: null,
  });
  const solved = state.title !== null;

  useEffect(() => {
    if (!solved) return;
    vibrate([60, 40, 60, 40, 200]);
    return celebrate(2500);
  }, [solved]);

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-5 pt-4">
      {no === 1 ? <Equations /> : <RankingBoard />}
      {solved ? (
        <p
          role="status"
          className="oto-washi oto-display animate-[bear-pop_0.45s_ease-out] px-8 py-5 text-3xl text-red-600"
        >
          ○ 正解!
          <span className="block text-xl text-red-950">「{state.title}」</span>
        </p>
      ) : (
        <>
          <Hints no={no} />
          <form
            action={action}
            className="flex w-full flex-col items-center gap-3"
          >
            <input
              name="answer"
              aria-label="回答"
              placeholder="回答"
              autoComplete="off"
              maxLength={20}
              required
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              // 小さい文字だと、iPhone が入力時に画面を拡大するので、大きめにする
              className="w-full max-w-xs rounded-xl border-4 border-amber-300 bg-white px-4 py-3 text-center text-2xl font-bold text-red-950 focus:ring-4 focus:ring-amber-200 focus:outline-none"
            />
            <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
              回答する
            </button>
            <WrongAnswer attempt={state} />
          </form>
        </>
      )}
    </div>
  );
}
