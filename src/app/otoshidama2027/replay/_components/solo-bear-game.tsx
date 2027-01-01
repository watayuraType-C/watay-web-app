/**
 * 1人用の、クマから取り返せ(挑戦2)。端末の中だけで進み、金額は記録しない。
 */
"use client";

import { useEffect, useState } from "react";
import {
  amountFor,
  BEAR_LEVELS,
  type BearLevel,
  DEFAULT_BEAR_LEVEL,
  GOAL_YEN,
  phaseAt,
} from "@/features/otoshidama2027/bear";
import {
  advanceSoloBear,
  pressSoloBear,
  releaseSoloBear,
  type SoloBear,
  startSoloBear,
} from "@/features/otoshidama2027/replay";
import { BearScene, Shout } from "../../_components/bear-scene";
import { enableSound, play } from "../../_components/bear-sounds";
import { burst, celebrate, vibrate } from "../../_components/effects";
import { LevelPicker } from "../../_components/level-picker";
import { PRIMARY_BUTTON } from "../../_components/screen";

/** 金額を「1,200円」の形にする。 */
const yen = (value: number) => `${value.toLocaleString("ja-JP")}円`;

/** クマ、合計、長押しボタンを表示する。 */
export function SoloBearGame() {
  const [game, setGame] = useState<SoloBear | null>(null);
  const [now, setNow] = useState(0);
  const [level, setLevel] = useState<BearLevel>(DEFAULT_BEAR_LEVEL);
  const won = game !== null && game.total >= GOAL_YEN;
  const playing = game !== null && !won;
  const phase = game ? phaseAt(game.round, now) : "sleeping";
  const holding = game !== null && game.pressMs !== null;
  const result = game?.result ?? null;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const time = performance.now();
      setNow(time);
      setGame((value) => value && advanceSoloBear(value, time, Math.random));
    }, 50);
    return () => clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    if (phase === "peeking") play("peek");
    else if (phase === "awake") play("wake");
    else if (phase === "sleeping") play("snore");
  }, [playing, phase]);

  // 押している間は、鼓動のように震わせて、緊張感を出す
  useEffect(() => {
    if (!holding) return;
    const timer = setInterval(() => vibrate([25, 90, 25]), 700);
    return () => clearInterval(timer);
  }, [holding]);

  useEffect(() => {
    if (!result) return;
    if (result.caught) {
      vibrate([500, 100, 500]);
    } else if (result.amount > 0) {
      play("coin");
      vibrate([40, 30, 40]);
      burst(window.innerWidth / 2, window.innerHeight * 0.7, {
        count: 30 + Math.min(result.amount / 25, 150),
        power: 700,
        kind: "coin",
      });
    }
  }, [result]);

  useEffect(() => {
    if (!won) return;
    play("fanfare");
    return celebrate(4000);
  }, [won]);

  /** 0円から始める。 */
  const start = () => {
    enableSound();
    const time = performance.now();
    setNow(time);
    setGame(startSoloBear(level, time, Math.random));
  };
  const release = (time: number) =>
    setGame((value) => value && releaseSoloBear(value, time));

  if (!game || won) {
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-4">
        <BearScene scene={won ? "escape" : "sleeping"}>
          {won && <Shout>取り返した!!</Shout>}
        </BearScene>
        <p className="font-bold">
          {won
            ? `${yen(game.total)}を取り返した!`
            : `起きる前に指を離して、${yen(GOAL_YEN)}を目指そう。捕まったら0円!`}
        </p>
        <LevelPicker levels={BEAR_LEVELS} value={level} onChange={setLevel} />
        <button type="button" onClick={start} className={PRIMARY_BUTTON}>
          {won ? "もう一度遊ぶ" : "スタート"}
        </button>
      </div>
    );
  }

  const elapsed = now - game.round.startAt;
  const earned =
    game.pressMs === null
      ? 0
      : amountFor(elapsed - game.pressMs, game.round.level);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-3">
      <p className="oto-panel oto-display w-full px-4 py-2 text-2xl text-amber-300 tabular-nums">
        {yen(game.total)}
        <span className="text-base text-amber-100"> / {yen(GOAL_YEN)}</span>
      </p>
      <BearScene scene={phase}>
        {phase === "countdown" && (
          <Shout key={Math.ceil(-elapsed / 1000)}>
            {Math.ceil(-elapsed / 1000)}
          </Shout>
        )}
        {phase === "awake" && (
          <div className="mt-auto pb-2">
            <Shout>{result?.caught ? "全額うばわれた!!" : "起きた!!"}</Shout>
          </div>
        )}
      </BearScene>
      {result ? (
        <p role="status" className="oto-display py-8 text-3xl text-amber-300">
          {result.caught
            ? "😱 捕まった!"
            : result.amount > 0
              ? `💰 ${yen(result.amount)} ゲット!`
              : "0円… もっと長く押そう"}
        </p>
      ) : (
        <>
          <p className="font-mono text-4xl font-black text-amber-300 tabular-nums">
            {yen(earned)}
          </p>
          <button
            type="button"
            disabled={phase === "countdown" || phase === "awake"}
            onPointerDown={(event) => {
              // 指が少しずれても、離したことにならないようにする
              event.currentTarget.setPointerCapture(event.pointerId);
              const time = event.timeStamp;
              setGame((value) => value && pressSoloBear(value, time));
            }}
            onPointerUp={(event) => release(event.timeStamp)}
            onPointerCancel={(event) => release(event.timeStamp)}
            // 長押しで、コピーなどのメニューが出ないようにする
            onContextMenu={(event) => event.preventDefault()}
            className={`oto-display size-40 touch-none rounded-full border-8 text-lg select-none [-webkit-touch-callout:none] disabled:opacity-50 ${
              holding
                ? "scale-95 border-red-300 bg-gradient-to-b from-red-500 to-red-800 text-white shadow-[0_0_50px_18px_rgb(239_68_68/0.8)]"
                : "border-amber-100 bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-500 text-red-950"
            }`}
          >
            {holding ? "離すと持ち帰る" : "長押しで取り返す"}
          </button>
        </>
      )}
    </div>
  );
}
