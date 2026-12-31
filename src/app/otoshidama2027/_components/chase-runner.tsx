/**
 * 挑戦5の参加者の画面。タップでジャンプして障害物をよける。当たり外れは、このスマホの中で判定する。
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addJump,
  heightAt,
  isHit,
  type Level,
  LEVELS,
  makeCourse,
  type Runner,
  runnerStatus,
} from "@/features/otoshidama2027/chase";
import { reportChaseResult } from "../actions";
import { Shout } from "./bear-scene";
import { ChaseStage } from "./chase-stage";

/** このスマホで決まった結果。 */
type Result = { ms: number; finished: boolean };

/** 当たりを調べる刻み(ミリ秒)。画面の描き替えより細かくして、すり抜けを防ぐ。 */
const STEP_MS = 10;

/**
 * 1回分の走り。回が変わるたびに、作り直して使う。
 * 画面を開き直すとジャンプの記録が消えるので、走行中の再読み込みは、最初の障害物でアウトになる。
 */
export function ChaseRunner({
  runId,
  level,
  startAt,
  record,
  toServer,
}: {
  runId: string;
  level: Level;
  startAt: number;
  record: Runner;
  toServer: (time: number) => number;
}) {
  const course = useMemo(() => makeCourse(runId, level), [runId, level]);
  const { durationMs } = LEVELS[level];
  /** 走り始めの時刻を、この端末の時計(performance.now)で表したもの。 */
  const origin = useRef<number | null>(null);
  const jumps = useRef<number[]>([]);
  const [ms, setMs] = useState(-1);
  const [height, setHeight] = useState(0);
  const [result, setResult] = useState<Result | null>(
    record.endedMs === null
      ? null
      : { ms: record.endedMs, finished: record.finished },
  );
  const over = result !== null || record.forced;

  useEffect(() => {
    if (over) return;
    let frame = 0;
    let checked = 0;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      // サーバーとの時刻の差は、最初の取り直しで分かる。分かるまでは待ち、途中で変えない
      if (origin.current === null) {
        const offset = toServer(0);
        if (offset === 0) return;
        origin.current = startAt - offset;
      }
      const now = performance.now() - origin.current;
      const until = Math.min(now, durationMs);
      // 画面が止まっていた間の分も順に調べて、障害物を飛ばせないようにする
      for (; checked <= until; checked += STEP_MS) {
        if (isHit(level, course, jumps.current, checked)) {
          setMs(checked);
          setHeight(heightAt(jumps.current, checked));
          setResult({ ms: Math.round(checked), finished: false });
          cancelAnimationFrame(frame);
          return;
        }
      }
      setMs(now);
      setHeight(heightAt(jumps.current, now));
      if (now >= durationMs) {
        setResult({ ms: durationMs, finished: true });
        cancelAnimationFrame(frame);
      }
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [over, toServer, startAt, durationMs, level, course]);

  // 結果は、通信に失敗しても、届くまで送り直す
  const recorded = record.endedMs !== null;
  useEffect(() => {
    if (!result || recorded) return;
    const send = () =>
      reportChaseResult(runId, result.ms, result.finished).catch(() => {});
    void send();
    const timer = setInterval(send, 2000);
    return () => clearInterval(timer);
  }, [result, recorded, runId]);

  /** 押した時刻で、ジャンプする。 */
  const jump = (time: number) => {
    if (over || origin.current === null) return;
    const at = time - origin.current;
    if (at >= 0) jumps.current = addJump(jumps.current, at);
  };

  const status = record.forced
    ? "success"
    : result
      ? runnerStatus({ ...record, endedMs: result.ms, ...result })
      : "running";

  return (
    <div
      onPointerDown={(event) => jump(event.timeStamp)}
      className="flex w-full touch-none flex-col items-center gap-3 select-none"
    >
      <ChaseStage
        level={level}
        course={course}
        ms={Math.max(result?.ms ?? ms, 0)}
        height={height}
      >
        {ms < 0 && !over && (
          <Shout key={Math.ceil(-ms / 1000)}>{Math.ceil(-ms / 1000)}</Shout>
        )}
        {status === "failed" && <Shout>アウト!!</Shout>}
        {status === "success" && <Shout>成功!!</Shout>}
      </ChaseStage>
      {status === "running" ? (
        <button
          type="button"
          className="h-40 w-full rounded-3xl border-4 border-white bg-emerald-500 text-4xl font-black text-white shadow-2xl active:scale-95"
        >
          ジャンプ!
        </button>
      ) : (
        <p
          role="status"
          className="rounded-2xl bg-black/50 px-5 py-4 font-bold"
        >
          {status === "failed"
            ? "ぶつかった! 全員でやり直しです。テレビの合図を待とう"
            : "走り切った! 仲間を応援しよう"}
        </p>
      )}
    </div>
  );
}
