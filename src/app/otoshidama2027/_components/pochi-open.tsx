/**
 * 最後の画面の、大きなポチ袋。3回タップすると開いて、お祝いが始まる。
 */
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { play } from "./bear-sounds";
import { burstFrom, celebrate, vibrate } from "./effects";
import { Family } from "./family";

/** 開くまでのタップの回数。 */
const TAPS = 3;

/** ポチ袋と、開いた後のお祝いを表示する。音は、主催者の画面(テレビ)だけで鳴らす。 */
export function PochiOpen({ isHost }: { isHost: boolean }) {
  const [taps, setTaps] = useState(0);
  const image = useRef<HTMLImageElement>(null);
  const opened = taps >= TAPS;

  useEffect(() => {
    if (!opened) return;
    vibrate([100, 50, 100, 50, 400]);
    if (isHost) play("open");
    const timer = setTimeout(() => isHost && play("fanfare"), 700);
    const stop = celebrate(9000);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [opened, isHost]);

  if (opened) {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 animate-[oto-flash_1s_ease-out_both] bg-white"
        />
        <p className="oto-brush animate-[bear-pop_0.5s_ease-out_both] text-3xl sm:text-5xl">
          お年玉確保!
        </p>
        <h1 className="animate-[bear-pop_0.6s_0.2s_ease-out_both] text-[clamp(3rem,14vw,7.5rem)] leading-tight">
          <span className="oto-gold">おめでとう!</span>
        </h1>
        <Family className="h-[30svh] w-full max-w-2xl" />
        <p className="oto-washi animate-[bear-pop_0.5s_1s_ease-out_both] px-7 py-5 text-xl leading-relaxed font-black sm:text-3xl">
          お年玉を受け取ってください
        </p>
        <p className="oto-brush text-2xl">おしまい</p>
        <Link href="/otoshidama2027/map" className="text-sm underline">
          map へ戻る
        </Link>
      </>
    );
  }

  return (
    <>
      <h1 className="text-4xl sm:text-6xl">
        <span className="oto-gold">初日の出だ!</span>
      </h1>
      <p className="text-xl font-bold [text-shadow:0_2px_6px_#000] sm:text-2xl">
        取り返したお年玉を、開けてみよう
      </p>
      <button
        type="button"
        aria-label={`ポチ袋を開ける。あと${TAPS - taps}回`}
        onClick={() => {
          setTaps(taps + 1);
          vibrate(50);
          if (isHost) play("tap");
          burstFrom(image.current, {
            count: 26 + taps * 20,
            power: 420 + taps * 160,
            kind: "mix",
          });
          // 叩くたびに、だんだん大きく揺れる
          image.current?.animate(
            [0, -7, 7, -5, 4, 0].map((angle) => ({
              transform: `rotate(${angle * (taps + 1)}deg) scale(${1.06 + taps * 0.05})`,
            })),
            { duration: 420 },
          );
        }}
        className="relative touch-manipulation select-none"
      >
        <span
          aria-hidden="true"
          className="oto-rays absolute top-1/2 left-1/2 aspect-square w-[240%] -translate-1/2 [--ray:rgb(255_255_255/0.55)]"
        />
        <span className="block animate-[oto-bob_1.4s_ease-in-out_infinite]">
          <Image
            ref={image}
            src="/otoshidama2027/pochi.webp"
            alt=""
            width={329}
            height={508}
            unoptimized
            loading="eager"
            draggable={false}
            className="relative h-[42svh] w-auto drop-shadow-[0_0_40px_rgb(255_240_180/0.95)]"
          />
        </span>
      </button>
      <p className="oto-display oto-pulse text-2xl [text-shadow:0_3px_8px_#000] sm:text-4xl">
        タップ! あと{TAPS - taps}回
      </p>
    </>
  );
}
