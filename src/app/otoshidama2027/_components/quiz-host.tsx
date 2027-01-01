/**
 * 挑戦5の主催者の画面(テレビ)。6枚の絵と、3人の正解数を見せる。答えは、どこにも出さない。
 */
"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { QUIZ_NUMBERS } from "@/features/otoshidama2027/quiz";
import type { Seat } from "@/features/otoshidama2027/timer";
import { play } from "./bear-sounds";
import { burst } from "./effects";

/** 絵の一覧と、正解数を表示する。絵を押すと、テレビいっぱいに大きくする。 */
export function QuizHost({
  counts,
  isHost,
}: {
  counts: { seat: Seat; count: number }[];
  isHost: boolean;
}) {
  const [zoomed, setZoomed] = useState<number | null>(null);
  const total = counts.reduce((sum, { count }) => sum + count, 0);
  const previous = useRef(total);

  // 誰かが正解したら、音と火花で知らせる
  useEffect(() => {
    if (total > previous.current) {
      if (isHost) play("coin");
      burst(window.innerWidth / 2, window.innerHeight * 0.8, {
        count: 60,
        kind: "mix",
      });
    }
    previous.current = total;
  }, [total, isHost]);

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-4 lg:max-w-[min(80rem,148svh)]">
      <ul className="grid w-full grid-cols-2 gap-3 lg:grid-cols-3">
        {QUIZ_NUMBERS.map((no) => (
          <li key={no} className="oto-in" style={{ ["--i" as string]: no * 2 }}>
            <button
              type="button"
              aria-label={`問題${no}の絵を大きくする`}
              onClick={() => setZoomed(no)}
              className="relative block aspect-video w-full overflow-hidden rounded-xl border-4 border-amber-300 shadow-xl shadow-black/50"
            >
              <Image
                src={`/otoshidama2027/quiz-${no}.webp`}
                alt=""
                fill
                unoptimized
                loading="eager"
                className="object-cover"
              />
              <span className="oto-display absolute top-2 left-2 rounded-lg border-2 border-amber-200 bg-red-700 px-3 py-0.5 text-xl">
                {no}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <ul aria-label="正解した数" className="grid w-full grid-cols-3 gap-3">
        {counts.map(({ seat, count }) => (
          <li
            key={seat}
            className="oto-panel flex flex-wrap items-center justify-center gap-x-4 px-3 py-2"
          >
            <span className="font-bold">{seat}</span>
            <span
              // 増えるたびに、数字を弾ませる
              key={count}
              className="oto-display animate-[bear-pop_0.5s_ease-out] text-2xl text-amber-300 sm:text-3xl"
            >
              {count}/{QUIZ_NUMBERS.length}
            </span>
          </li>
        ))}
      </ul>
      {zoomed !== null && (
        <button
          type="button"
          autoFocus
          aria-label="大きい絵を閉じる"
          onClick={() => setZoomed(null)}
          onKeyDown={(event) => event.key === "Escape" && setZoomed(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
        >
          <span className="relative block aspect-video w-full max-w-[calc(177svh-4rem)] animate-[bear-pop_0.3s_ease-out] overflow-hidden rounded-2xl border-4 border-amber-300">
            <Image
              src={`/otoshidama2027/quiz-${zoomed}.webp`}
              alt={`問題${zoomed}の絵`}
              fill
              unoptimized
              className="object-cover"
            />
            <span className="oto-display absolute top-3 left-3 rounded-lg border-2 border-amber-200 bg-red-700 px-4 py-1 text-3xl text-white">
              {zoomed}
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
