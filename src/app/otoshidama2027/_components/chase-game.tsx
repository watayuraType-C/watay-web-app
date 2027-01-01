/**
 * 挑戦5(悪いクマを追え)の画面。参加者はジャンプして走り、主催者の画面(テレビ)は3人の様子と音を出す。
 */
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CHALLENGE5_NO,
  type ChaseState,
  isRunCleared,
  runnerStatus,
} from "@/features/otoshidama2027/chase";
import type { Seat } from "@/features/otoshidama2027/timer";
import { Shout } from "./bear-scene";
import { enableSound, play } from "./bear-sounds";
import { ChaseHost } from "./chase-host";
import { ChaseRunner } from "./chase-runner";
import { markCelebrated } from "./celebration";
import { celebrate, vibrate } from "./effects";
import { PRIMARY_BUTTON } from "./screen";
import { useLiveState } from "./use-live-state";

/** 捕まえたあとの演出。網、お詫びの順に見せる。 */
function Captured({ isHost }: { isHost: boolean }) {
  const [returned, setReturned] = useState(false);

  useEffect(() => {
    if (isHost) play("fanfare");
    vibrate([100, 60, 100, 60, 400]);
    // ここで祝うので、後で map に戻ったときに、同じお祝いを繰り返さない
    markCelebrated(CHALLENGE5_NO);
    const stop = celebrate(8000);
    const timer = setTimeout(() => setReturned(true), 4500);
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [isHost]);

  return (
    <div className="flex w-full max-w-4xl flex-col items-center gap-4">
      <div className="@container relative aspect-video w-full overflow-hidden rounded-2xl border-4 border-amber-300 shadow-2xl">
        <Image
          src={`/otoshidama2027/chase-${returned ? "return" : "net"}.webp`}
          alt={
            returned
              ? "クマが正座して、じっちゃんにお年玉を返している"
              : "逃げるクマに、網が飛んでいく"
          }
          fill
          unoptimized
          loading="eager"
          className="animate-[oto-kenburns_6s_ease-out_both] object-cover"
        />
        {!returned && (
          <div className="absolute inset-0 flex items-end justify-center pb-2">
            <Shout>つかまえた!!</Shout>
          </div>
        )}
      </div>
      {returned && (
        <>
          <p className="oto-washi oto-display animate-[bear-pop_0.5s_ease-out] px-6 py-4 text-xl sm:text-3xl">
            「お年玉は、じっちゃんに返します…」
          </p>
          <Link
            href="/otoshidama2027/ending"
            className={`${PRIMARY_BUTTON} oto-pulse`}
          >
            エンディングへ
          </Link>
        </>
      )}
    </div>
  );
}

/** 挑戦5の画面全体。`seat` が無い人(主催者)は、テレビに映す画面になる。 */
export function ChaseGame({
  initial,
  seat,
  isHost,
}: {
  initial: ChaseState;
  seat: Seat | null;
  isHost: boolean;
}) {
  const { state, now, reload, toServer } = useLiveState(
    "/api/otoshidama2027/chase",
    initial,
  );
  const { run, runners } = state;
  const cleared = isRunCleared(runners);
  const count =
    run && now < run.startAt ? Math.ceil((run.startAt - now) / 1000) : null;
  const running =
    run !== null &&
    count === null &&
    runners.some((runner) => runnerStatus(runner) === "running");
  const successes = runners.filter((r) => runnerStatus(r) === "success").length;
  const failures = runners.filter((r) => runnerStatus(r) === "failed").length;

  // 音は、テレビにつないだ主催者の画面だけで鳴らす
  useEffect(() => {
    if (isHost && count !== null) play("count");
  }, [isHost, count]);
  useEffect(() => {
    if (!isHost || !running) return;
    play("bike");
    const timer = setInterval(() => play("bike"), 4000);
    return () => clearInterval(timer);
  }, [isHost, running]);
  const previous = useRef({ successes, failures });
  useEffect(() => {
    if (isHost && successes > previous.current.successes) play("coin");
    if (isHost && failures > previous.current.failures) play("wake");
    previous.current = { successes, failures };
  }, [isHost, successes, failures]);

  if (cleared) return <Captured isHost={isHost} />;

  if (!seat) {
    return (
      <ChaseHost
        state={state}
        now={now}
        reload={reload}
        onStart={enableSound}
      />
    );
  }

  const record = runners.find((runner) => runner.seat === seat);
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-3">
      {run && record ? (
        <ChaseRunner
          // やり直したら、画面の中の状態を作り直す
          key={run.runId}
          runId={run.runId}
          level={run.level}
          startAt={run.startAt}
          record={record}
          toServer={toServer}
        />
      ) : (
        <p className="oto-panel px-6 py-6 text-lg leading-relaxed font-bold">
          <Image
            src="/otoshidama2027/chase-hero.webp"
            alt="追跡サイドカーに乗る3人"
            width={800}
            height={673}
            unoptimized
            loading="eager"
            className="mx-auto mb-4 w-56 animate-[oto-bob_0.5s_ease-in-out_infinite]"
          />
          画面をタップしてジャンプ! 障害物をよけて、クマに追いつこう。
          <span className="mt-2 block text-amber-300">
            テレビの合図で、一斉にスタートします
          </span>
        </p>
      )}
    </div>
  );
}
