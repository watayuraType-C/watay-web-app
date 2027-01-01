/**
 * 答えを間違えたときの演出。クマが出てきて笑い、画面が揺れる。
 */
"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { vibrate } from "./effects";

/**
 * `attempt` は、送るたびに新しくなる結果。続けて間違えても、そのたびに揺らすために使う。
 */
export function WrongAnswer({ attempt }: { attempt: { wrong: boolean } }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!attempt.wrong) return;
    vibrate([60, 40, 60]);
    // 小さい画面では、入力欄の下に隠れるので、見える所まで動かす
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    ref.current?.animate(
      [0, -14, 12, -9, 6, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 420 },
    );
  }, [attempt]);

  if (!attempt.wrong) return null;
  return (
    <div
      ref={ref}
      role="alert"
      className="flex w-full max-w-md items-end justify-center gap-2 text-left"
    >
      <Image
        src="/otoshidama2027/char-bear.webp"
        alt=""
        width={430}
        height={820}
        unoptimized
        className="h-28 w-24 animate-[oto-bob_0.3s_ease-in-out_infinite] object-cover object-top"
      />
      <p className="oto-washi flex-1 px-4 py-3 font-bold">
        <span className="oto-display block text-xl text-red-700">
          ガハハ! ちがうぞ!
        </span>
        もう一度考えよう
      </p>
    </div>
  );
}
