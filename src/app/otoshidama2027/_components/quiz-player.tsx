/**
 * 挑戦5の参加者の画面。6枚の絵を、好きな順に答える。答えはブラウザに送らず、Server Action で判定する。
 */
"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { QUIZ_NUMBERS } from "@/features/otoshidama2027/quiz";
import { answerQuiz } from "../actions";
import { burstFrom, vibrate } from "./effects";

/** 1問分の絵と回答欄。`solvedTitle` があれば、正解済みとして題名を見せる。 */
function Question({
  no,
  solvedTitle,
}: {
  no: number;
  solvedTitle: string | null;
}) {
  const card = useRef<HTMLLIElement>(null);
  const [answer, setAnswer] = useState("");
  const [state, action, pending] = useActionState(answerQuiz.bind(null, no), {
    wrong: false,
    title: null,
  });
  const title = solvedTitle ?? state.title;

  // 答えた瞬間に、手応えを返す。`state` は送るたびに新しくなるので、続けて間違えても毎回揺れる
  useEffect(() => {
    if (state.title) {
      vibrate([40, 40, 40, 40, 160]);
      burstFrom(card.current, { count: 90, power: 620, kind: "mix" });
    } else if (state.wrong) {
      vibrate([60, 40, 60]);
      card.current?.animate(
        [0, -12, 10, -7, 5, 0].map((x) => ({
          transform: `translateX(${x}px)`,
        })),
        { duration: 400 },
      );
    }
  }, [state]);

  return (
    <li
      ref={card}
      id={`quiz-${no}`}
      className={`oto-panel scroll-mt-20 overflow-hidden p-3 ${
        title ? "shadow-[0_0_30px_6px_rgb(252_211_77/0.5)]" : ""
      }`}
    >
      <div className="relative aspect-video overflow-hidden rounded-xl">
        <Image
          src={`/otoshidama2027/quiz-${no}.webp`}
          alt={`問題${no}の絵`}
          fill
          unoptimized
          loading={no <= 2 ? "eager" : "lazy"}
          className="object-cover"
        />
        <span className="oto-display absolute top-2 left-2 rounded-lg border-2 border-amber-200 bg-red-700 px-3 py-0.5 text-lg">
          {no}
        </span>
        {title && (
          <span
            aria-hidden="true"
            className="absolute inset-0 flex animate-[oto-stamp_0.45s_ease-in_both] items-center justify-center"
          >
            <span className="size-28 rounded-full border-[14px] border-red-500 shadow-[0_0_20px_rgb(0_0_0/0.6)]" />
          </span>
        )}
      </div>
      {title ? (
        <p role="status" className="oto-display pt-3 pb-1 text-xl">
          <span className="text-red-400">正解!</span>{" "}
          <span className="text-amber-300">{title}</span>
        </p>
      ) : (
        <form action={action} className="flex flex-col gap-2 pt-3">
          <div className="flex gap-2">
            <input
              name="answer"
              aria-label={`問題${no}の答え(アニメの題名)`}
              placeholder="アニメの題名"
              autoComplete="off"
              enterKeyHint="send"
              maxLength={30}
              required
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              // 小さい文字だと、iPhone が入力時に画面を拡大するので、大きめにする
              className="min-w-0 flex-1 rounded-xl border-4 border-amber-300 bg-white px-3 py-2 text-lg font-bold text-red-950 focus:ring-4 focus:ring-amber-200 focus:outline-none"
            />
            <button
              type="submit"
              disabled={pending}
              className="oto-btn rounded-xl px-4 py-2 text-base"
            >
              回答
            </button>
          </div>
          {state.wrong && !pending && (
            <p role="alert" className="font-bold text-amber-100">
              <span className="oto-display mr-2 text-2xl text-sky-300">×</span>
              ちがうみたい。もう一度!
            </p>
          )}
        </form>
      )}
    </li>
  );
}

/** 自分の進み具合と、6問を並べて表示する。`solved` は、自分が正解済みの問題。 */
export function QuizPlayer({
  solved,
}: {
  solved: { no: number; title: string }[];
}) {
  const titles = new Map(solved.map(({ no, title }) => [no, title]));

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {/* 何問目が残っているかが、どこまで下げても見えるように、上に貼り付ける */}
      <nav
        aria-label="問題の一覧"
        className="oto-panel sticky top-2 z-20 flex items-center justify-between px-4 py-2"
      >
        <span className="oto-display text-lg text-amber-300">
          {solved.length} / {QUIZ_NUMBERS.length}
        </span>
        <span className="flex gap-1.5">
          {QUIZ_NUMBERS.map((no) => (
            <a
              key={no}
              href={`#quiz-${no}`}
              aria-label={`問題${no}へ${titles.has(no) ? "(正解済み)" : ""}`}
              className={`flex size-9 items-center justify-center rounded-full border-2 font-black ${
                titles.has(no)
                  ? "border-amber-100 bg-amber-300 text-red-800"
                  : "border-white/50 bg-black/40"
              }`}
            >
              {titles.has(no) ? "○" : no}
            </a>
          ))}
        </span>
      </nav>
      <ul className="flex flex-col gap-5">
        {QUIZ_NUMBERS.map((no) => (
          <Question key={no} no={no} solvedTitle={titles.get(no) ?? null} />
        ))}
      </ul>
    </div>
  );
}
