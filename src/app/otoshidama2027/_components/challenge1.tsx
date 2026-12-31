/**
 * 挑戦1(不思議な数式)の画面の中身。問題の式と回答欄、主催者にはヒントのボタンを表示する。
 * 答えはブラウザに送らないように、判定は Server Action で行う。
 */
"use client";

import { useActionState, useState, useTransition } from "react";
import { answerChallenge1, getChallenge1Hints } from "../actions";
import { PRIMARY_BUTTON } from "./screen";

/** 問題の式。`right` が無い行が、当てる行。 */
const EQUATIONS = [
  { left: "1", add: "1", right: "もく" },
  { left: "2", add: "1", right: "にち" },
  { left: "3", add: "1", right: "にち" },
  { left: "12", add: "31", right: null },
] as const;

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
        className="rounded-full border border-amber-200/60 px-4 py-2 text-sm disabled:opacity-60"
      >
        {allShown
          ? "ヒントを隠す"
          : `ヒント${count + 1}を出す(主催者用)`}
      </button>
      {hints.slice(0, count).map((hint) => (
        <p
          key={hint}
          className="rounded-xl bg-amber-50 px-4 py-3 text-lg font-bold text-red-950"
        >
          {hint}
        </p>
      ))}
    </div>
  );
}

/** 問題の式と回答欄を表示する。 */
export function Challenge1({ isHost }: { isHost: boolean }) {
  const [answer, setAnswer] = useState("");
  const [state, action, pending] = useActionState(answerChallenge1, {
    wrong: false,
  });

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-6">
      <section className="w-full rounded-3xl bg-amber-50 px-4 py-6 text-neutral-800 shadow-xl shadow-black/30">
        <h2 className="text-lg font-black sm:text-2xl">
          2026年のルールで、
          <span className="block">？に入るひらがな2文字は？</span>
        </h2>
        <ul className="mx-auto mt-5 flex max-w-xs flex-col gap-3 text-3xl font-black">
          {EQUATIONS.map((row) => (
            // 「+」と「=」の位置が縦にそろうように、列の幅を決めておく
            <li
              key={`${row.left}-${row.add}`}
              className="grid grid-cols-[1fr_auto_1fr_auto_2fr] items-center gap-2"
            >
              <span>{row.left}</span>
              <span>＋</span>
              <span>{row.add}</span>
              <span>＝</span>
              {row.right ?? (
                <span className="rounded-xl border-4 border-rose-500 bg-rose-100 py-1 text-rose-600">
                  ？
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
      {isHost && <HostHints />}
      <form action={action} className="flex w-full flex-col items-center gap-3">
        <label htmlFor="answer" className="text-xl font-bold">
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
          className="w-full max-w-xs rounded-xl border-2 border-amber-200 bg-white px-4 py-3 text-center text-xl text-red-950"
        />
        <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
          回答する
        </button>
        {state.wrong && <p role="alert">ちがうみたい。もう一度考えよう</p>}
      </form>
    </div>
  );
}
