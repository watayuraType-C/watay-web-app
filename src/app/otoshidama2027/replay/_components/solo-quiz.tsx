/**
 * 1人用の、アニメの絵のクイズ(挑戦5)。正解は端末の中だけで数え、記録しない。
 */
"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { QUIZ_NUMBERS } from "@/features/otoshidama2027/quiz";
import { burstFrom, celebrate, vibrate } from "../../_components/effects";
import { checkQuiz, type ReplayResult } from "../actions";

/** 1問分の絵と回答欄。正解したら `onSolved` を呼ぶ。 */
function Question({ no, onSolved }: { no: number; onSolved: () => void }) {
  const card = useRef<HTMLLIElement>(null);
  const [answer, setAnswer] = useState("");
  const [state, action, pending] = useActionState(
    async (previous: ReplayResult, formData: FormData) => {
      const next = await checkQuiz(no, previous, formData);
      if (next.title) onSolved();
      return next;
    },
    { wrong: false, title: null },
  );

  useEffect(() => {
    if (state.title) {
      vibrate([40, 40, 160]);
      burstFrom(card.current, { count: 80, kind: "mix" });
    } else if (state.wrong) {
      vibrate([60, 40, 60]);
    }
  }, [state]);

  return (
    <li ref={card} className="oto-panel p-3">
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
      </div>
      {state.title ? (
        <p
          role="status"
          className="oto-display animate-[bear-pop_0.4s_ease-out] pt-3 text-xl text-amber-300"
        >
          ○ {state.title}
        </p>
      ) : (
        <form action={action} className="flex flex-col gap-2 pt-3">
          <div className="flex gap-2">
            <input
              name="answer"
              aria-label={`問題${no}の答え(アニメの題名)`}
              placeholder="アニメの題名"
              autoComplete="off"
              maxLength={30}
              required
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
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
            <p role="alert" className="font-bold">
              × ちがうみたい。もう一度!
            </p>
          )}
        </form>
      )}
    </li>
  );
}

/** 6問と、正解した数を表示する。 */
export function SoloQuiz() {
  const [count, setCount] = useState(0);
  const done = count === QUIZ_NUMBERS.length;

  useEffect(() => {
    if (done) return celebrate(4000);
  }, [done]);

  return (
    <>
      <p
        role="status"
        className="oto-panel oto-display sticky top-2 z-20 px-5 py-2 text-lg text-amber-300"
      >
        {done ? "全問正解!!" : `正解 ${count} / ${QUIZ_NUMBERS.length}`}
      </p>
      <ul className="grid w-full max-w-md gap-4 lg:max-w-6xl lg:grid-cols-3">
        {QUIZ_NUMBERS.map((no) => (
          <Question
            key={no}
            no={no}
            onSolved={() => setCount((value) => value + 1)}
          />
        ))}
      </ul>
    </>
  );
}
