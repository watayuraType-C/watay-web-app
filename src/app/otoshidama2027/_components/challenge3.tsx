/**
 * 挑戦3(2026年の流行語)の画面の中身。ランキングの画像、ヒント、回答欄を表示する。
 * 答えと暗証番号はブラウザに送らないように、判定はすべて Server Action で行う。
 */
"use client";

import Image from "next/image";
import { useActionState, useState, useTransition } from "react";
import type { Hint } from "@/features/otoshidama2027/challenge3";
import { answerChallenge3, getAllHints, openHint } from "../actions";
import { PRIMARY_BUTTON } from "./screen";

/** 入力欄の見た目。小さい文字だと、iPhone が入力時に画面を拡大するので、大きめにする。 */
const INPUT =
  "w-full rounded-xl border-2 border-amber-200 bg-white px-4 py-3 text-center text-xl text-red-950";

/** ヒントを順位ごとに表示する。 */
function HintCard({ hint }: { hint: Hint }) {
  return (
    <p className="rounded-xl bg-amber-50 px-4 py-3 text-red-950">
      <span className="block text-sm font-bold">{hint.rank}位のヒント</span>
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
    <form action={action} className="flex w-full flex-col items-center gap-2">
      <label htmlFor="pin">ヒントの暗証番号</label>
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
        className="rounded-full border border-amber-200 px-5 py-2 font-bold disabled:opacity-60"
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
        className="rounded-full border border-amber-200/60 px-4 py-2 text-sm disabled:opacity-60"
      >
        {hints ? "ヒントを隠す" : "ヒントを全部見る(主催者用)"}
      </button>
      {hints?.map((hint) => <HintCard key={hint.rank} hint={hint} />)}
    </div>
  );
}

/** ランキングの画像と、ヒント(役割で出し分ける)、回答欄を表示する。 */
export function Challenge3({ isHost }: { isHost: boolean }) {
  const [answer, setAnswer] = useState("");
  const [state, action, pending] = useActionState(answerChallenge3, {
    wrong: false,
  });

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-6">
      <Image
        src="/otoshidama2027/challenge3.webp"
        alt="中高生が選ぶ2026年の流行語。1位は○○②○で89人、2位は○○○③○で71人、3位は○①で69人、4位はメロい65人、5位はsetlog56人、6位は滅53人"
        width={867}
        height={445}
        // 文字がぼやけないように、画像は変換せずにそのまま表示する
        unoptimized
        priority
        className="h-auto w-full rounded-2xl bg-white"
      />
      {isHost ? <HostHints /> : <PinForm />}
      <form action={action} className="flex w-full flex-col items-center gap-3">
        <label htmlFor="answer" className="text-xl font-bold">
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
        {state.wrong && <p role="alert">ちがうみたい。もう一度考えよう</p>}
      </form>
    </div>
  );
}
