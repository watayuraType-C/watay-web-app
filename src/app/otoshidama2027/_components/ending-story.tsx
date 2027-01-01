/**
 * エンディング動画がまだ無いときに、代わりに見せる紙芝居。数秒ごとに、自動で次の場面へ進む。
 */
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { celebrate } from "./effects";
import { Family } from "./family";
import { TypeText } from "./guide";
import { PRIMARY_BUTTON, SUB_BUTTON } from "./screen";

/** 場面の一覧。`picture` が無い場面では、みんなが喜ぶ絵を出す。 */
const SCENES = [
  {
    picture: "chase-net",
    text: "長い夜の追跡の末に、3人はついに、悪いクマをつかまえた。",
  },
  {
    picture: "chase-return",
    text: "クマは正座して言った。「お年玉は、じっちゃんに返します…」",
  },
  {
    picture: null,
    text: "じっちゃんも、ばあちゃんも、ひつじも、飛びはねて大よろこび!",
  },
] as const;

/** 1つの場面を見せる時間(ミリ秒)。 */
const SCENE_MS = 7000;

/** 紙芝居を表示する。最後の場面で、初日の出の画面へ進むボタンを出す。 */
export function EndingStory() {
  const [index, setIndex] = useState(0);
  const scene = SCENES[index];
  const isLast = index === SCENES.length - 1;

  useEffect(() => {
    if (isLast) return celebrate(4000);
    const timer = setTimeout(() => setIndex((value) => value + 1), SCENE_MS);
    return () => clearTimeout(timer);
  }, [index, isLast]);

  return (
    <div className="flex w-full max-w-4xl lg:max-w-[min(56rem,88svh)] flex-col items-center gap-5">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border-4 border-amber-300 bg-gradient-to-b from-rose-700 via-orange-400 to-amber-200 shadow-2xl shadow-black/60">
        {scene.picture ? (
          <Image
            key={scene.picture}
            src={`/otoshidama2027/${scene.picture}.webp`}
            alt=""
            fill
            unoptimized
            loading="eager"
            className="animate-[oto-kenburns_8s_ease-out_both] object-cover"
          />
        ) : (
          <>
            <div className="oto-rays absolute top-1/2 left-1/2 aspect-square w-[130%] -translate-1/2 [--ray:rgb(255_255_255/0.4)]" />
            <Family className="absolute inset-x-2 bottom-0 h-[85%]" />
          </>
        )}
      </div>
      <p className="oto-panel min-h-28 w-full px-6 py-5 lg:min-h-0 lg:py-4 text-lg leading-relaxed sm:text-2xl">
        <span className="oto-brush">
          <TypeText text={scene.text} delay={index === 0 ? 0.9 : 0.3} />
        </span>
      </p>
      {isLast ? (
        <Link
          href="/otoshidama2027/goal"
          className={`${PRIMARY_BUTTON} oto-pulse`}
        >
          初日の出を見に行く
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => setIndex(index + 1)}
          className={SUB_BUTTON}
        >
          次へ ▶
        </button>
      )}
    </div>
  );
}
