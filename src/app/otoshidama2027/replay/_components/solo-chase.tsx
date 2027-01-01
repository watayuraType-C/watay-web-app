/**
 * 1人用の、悪いクマを追え(挑戦6)。当たり外れは端末の中で判定し、結果は記録しない。
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addJump,
  CHASE_COUNTDOWN_MS,
  CHASE_MS,
  DEFAULT_LEVEL,
  heightAt,
  isHit,
  type Level,
  LEVELS,
  makeCourse,
  passedCount,
} from "@/features/otoshidama2027/chase";
import { Shout } from "../../_components/bear-scene";
import { enableSound, play } from "../../_components/bear-sounds";
import { ChaseStage } from "../../_components/chase-stage";
import { burstFrom, celebrate, vibrate } from "../../_components/effects";
import { PRIMARY_BUTTON } from "../../_components/screen";

/** 当たりを調べる刻み(ミリ秒)。画面の描き替えより細かくして、すり抜けを防ぐ。 */
const STEP_MS = 10;

/** 1回の走りの設定。`startAt` は、端末の時計(performance.now)での走り始めの時刻。 */
type Run = { id: string; level: Level; startAt: number };

/** 1回分の走り。やり直すたびに、作り直して使う。 */
function SoloRun({ run, onRetry }: { run: Run; onRetry: () => void }) {
  const course = useMemo(() => makeCourse(run.id, run.level), [run]);
  const stage = useRef<HTMLDivElement>(null);
  const jumps = useRef<number[]>([]);
  const [ms, setMs] = useState(-CHASE_COUNTDOWN_MS);
  const [height, setHeight] = useState(0);
  const [result, setResult] = useState<"success" | "failed" | null>(null);

  useEffect(() => {
    if (result) return;
    let frame = 0;
    let checked = 0;
    const loop = () => {
      const now = performance.now() - run.startAt;
      // 画面が止まっていた間の分も順に調べて、障害物を飛ばせないようにする
      for (; checked <= Math.min(now, CHASE_MS); checked += STEP_MS) {
        if (isHit(course, jumps.current, checked)) {
          setMs(checked);
          setHeight(heightAt(jumps.current, checked));
          setResult("failed");
          return;
        }
      }
      setMs(Math.min(now, CHASE_MS));
      setHeight(heightAt(jumps.current, now));
      if (now >= CHASE_MS) {
        setResult("success");
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [result, run, course]);

  useEffect(() => {
    if (!result) return;
    if (result === "success") {
      play("fanfare");
      vibrate([60, 40, 60, 40, 250]);
      return celebrate(3000);
    }
    play("wake");
    vibrate([350]);
    burstFrom(stage.current, { count: 40, kind: "spark" });
  }, [result]);

  /** 押した時刻で、ジャンプする。 */
  const jump = (time: number) => {
    const at = time - run.startAt;
    if (result || at < 0) return;
    jumps.current = addJump(jumps.current, at);
    vibrate(20);
  };
  const shownMs = Math.max(ms, 0);

  return (
    <div
      ref={stage}
      onPointerDown={(event) => jump(event.timeStamp)}
      className="flex w-full max-w-md touch-none flex-col items-center gap-3 select-none"
    >
      <ChaseStage
        course={course}
        ms={shownMs}
        height={height}
        passed={passedCount(course, shownMs)}
        crashed={result === "failed"}
      >
        {ms < 0 && (
          <Shout key={Math.ceil(-ms / 1000)}>{Math.ceil(-ms / 1000)}</Shout>
        )}
        {result === "failed" && <Shout>アウト!!</Shout>}
        {result === "success" && <Shout>つかまえた!!</Shout>}
      </ChaseStage>
      {result ? (
        <button type="button" onClick={onRetry} className={PRIMARY_BUTTON}>
          もう一度走る
        </button>
      ) : (
        <button
          type="button"
          // キーボードで押した場合(クリック回数が0)も、跳べるようにする
          onClick={(event) => {
            if (event.detail === 0) jump(event.timeStamp);
          }}
          className="oto-btn h-36 w-full rounded-3xl text-4xl"
        >
          ジャンプ!
        </button>
      )}
    </div>
  );
}

/** 難易度の選択と、走りの画面を表示する。 */
export function SoloChase() {
  const [level, setLevel] = useState<Level>(DEFAULT_LEVEL);
  const [run, setRun] = useState<Run | null>(null);

  /** 新しいコースで走り始める。 */
  const start = () => {
    enableSound();
    setRun({
      id: String(Math.random()),
      level,
      startAt: performance.now() + CHASE_COUNTDOWN_MS,
    });
  };

  // 走っている間は出さない。難易度を変えたいときは「最初から」で戻る
  if (run) return <SoloRun key={run.id} run={run} onRetry={start} />;
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5">
      <ChaseStage course={[]} ms={0} height={0} passed={0} crashed={false} />
      <p className="font-bold">
        タップでジャンプ。45秒走り切ればクマに追いつく!
      </p>
      <div className="flex flex-wrap justify-center gap-2 text-sm">
        {(Object.keys(LEVELS) as Level[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === level}
            onClick={() => setLevel(key)}
            className="rounded-full border border-amber-200/60 px-4 py-2 aria-pressed:bg-amber-300 aria-pressed:font-bold aria-pressed:text-red-950"
          >
            {LEVELS[key].label}
          </button>
        ))}
      </div>
      <button type="button" onClick={start} className={PRIMARY_BUTTON}>
        スタート
      </button>
    </div>
  );
}
