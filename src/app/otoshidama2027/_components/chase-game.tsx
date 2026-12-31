/**
 * 挑戦5(悪いクマを追え)の画面。参加者は役目の操作をし、主催者の画面(テレビ)は追跡の様子と音を出す。
 */
"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  type ChaseState,
  distanceOf,
  progressOf,
  ROLES,
} from "@/features/otoshidama2027/chase";
import { type Seat, SEATS } from "@/features/otoshidama2027/timer";
import {
  forceChase,
  startChaseAction,
  throwChaseNet,
  updateChaseScore,
} from "../actions";
import { Confetti, KEYFRAMES, Shout } from "./bear-scene";
import { enableSound, play } from "./bear-sounds";
import {
  EngineControl,
  HandleControl,
  LookoutControl,
} from "./chase-controls";
import { ChaseStage } from "./chase-stage";
import { PRIMARY_BUTTON } from "./screen";
import { useLiveState } from "./use-live-state";

/** 席ごとの操作の部品。 */
const CONTROLS = {
  user1: EngineControl,
  user2: HandleControl,
  user3: LookoutControl,
};

/** 成功の数を送る間隔(ミリ秒)。連打のたびに送ると、通信が詰まるため。 */
const SEND_MS = 600;

/** 役目の進み具合のバー。 */
function Gauge({ seat, value }: { seat: Seat; value: number }) {
  return (
    <div className="w-full">
      <p className="flex justify-between text-sm font-bold">
        <span>
          {ROLES[seat].name}({seat})
        </span>
        <span>{value >= 1 ? "OK!" : `${Math.floor(value * 100)}%`}</span>
      </p>
      <div className="h-4 overflow-hidden rounded-full bg-black/40">
        <div
          className={`h-full transition-[width] duration-300 ${value >= 1 ? "bg-emerald-400" : "bg-amber-300"}`}
          style={{ width: `${value * 100}%` }}
        />
      </div>
    </div>
  );
}

/** 参加者の画面。役目を果たすと距離が縮まり、追いついたら、みんなで網を投げる。 */
function Player({
  seat,
  runId,
  distance,
  initialScore,
  toServer,
  reload,
}: {
  seat: Seat;
  runId: string;
  distance: number;
  initialScore: number;
  toServer: (time: number) => number;
  reload: () => Promise<void>;
}) {
  const [score, setScore] = useState(initialScore);
  const [thrown, setThrown] = useState(false);
  const sent = useRef(initialScore);
  const scoreRef = useRef(score);
  useEffect(() => {
    scoreRef.current = score;
  });
  const { goal, name, guide } = ROLES[seat];

  const point = useCallback(
    (delta: number) =>
      setScore((value) => Math.min(Math.max(value + delta, 0), goal)),
    [goal],
  );

  // 変わったときだけ、まとめて送る。失敗しても、次の回に送り直される
  useEffect(() => {
    const timer = setInterval(async () => {
      const value = scoreRef.current;
      if (value === sent.current) return;
      await updateChaseScore(runId, value);
      sent.current = value;
    }, SEND_MS);
    return () => clearInterval(timer);
  }, [runId]);

  // 網を投げたあと、そろわなかったら、もう一度押せるようにする
  useEffect(() => {
    if (!thrown) return;
    const timer = setTimeout(() => setThrown(false), 2000);
    return () => clearTimeout(timer);
  }, [thrown]);

  if (distance <= 0) {
    return (
      <div className="flex w-full flex-col items-center gap-3">
        <p className="text-xl font-black">
          追いついた! 「せーの!」で、3人同時に押せ!
        </p>
        <button
          type="button"
          disabled={thrown}
          onPointerDown={async (event) => {
            const pressedAt = toServer(event.timeStamp);
            setThrown(true);
            await throwChaseNet(runId, pressedAt);
            await reload();
          }}
          className="size-56 touch-manipulation rounded-full border-8 border-white bg-emerald-500 text-3xl font-black text-white shadow-2xl select-none disabled:opacity-50"
        >
          🕸️ 網を投げる!
        </button>
      </div>
    );
  }

  const Control = CONTROLS[seat];
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-lg font-black">
        あなたは<span className="text-amber-300">「{name}」</span>
        <span className="block text-base">{guide}</span>
      </p>
      <Gauge seat={seat} value={score / goal} />
      {score >= goal ? (
        <p className="rounded-2xl bg-emerald-600 px-6 py-4 text-xl font-black">
          役目をはたした! 仲間を応援しよう
        </p>
      ) : (
        <Control onPoint={point} />
      )}
    </div>
  );
}

/** 捕まえたあとの演出。網、お詫びの順に見せる。 */
function Captured({ isHost }: { isHost: boolean }) {
  const [returned, setReturned] = useState(false);

  useEffect(() => {
    if (isHost) play("fanfare");
    const timer = setTimeout(() => setReturned(true), 4500);
    return () => clearTimeout(timer);
  }, [isHost]);

  return (
    <div className="flex w-full max-w-4xl flex-col items-center gap-4">
      <style>{KEYFRAMES}</style>
      <Confetti />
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
          className="object-cover"
        />
        {!returned && (
          <div className="absolute inset-0 flex items-end justify-center pb-2">
            <Shout>つかまえた!!</Shout>
          </div>
        )}
      </div>
      {returned && (
        <>
          <p className="animate-[bear-pop_0.5s_ease-out] rounded-2xl bg-white px-5 py-3 text-2xl font-black text-red-950">
            🐻「お年玉は、じっちゃんに返します…」
          </p>
          <Link href="/otoshidama2027/ending" className={PRIMARY_BUTTON}>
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
  const { run } = state;
  const distance = distanceOf(state);
  const count =
    run && now < run.startAt ? Math.ceil((run.startAt - now) / 1000) : null;
  const chasing = run !== null && count === null && !run.captured;

  // 音は、テレビにつないだ主催者の画面だけで鳴らす
  useEffect(() => {
    if (isHost && count !== null) play("count");
  }, [isHost, count]);
  useEffect(() => {
    if (!isHost || !chasing) return;
    play("bike");
    const timer = setInterval(() => play("bike"), 4000);
    return () => clearInterval(timer);
  }, [isHost, chasing]);
  // 距離が10m縮まるごとに、音で知らせる
  const step = Math.ceil(distance / 10);
  const previousStep = useRef(step);
  useEffect(() => {
    if (isHost && step < previousStep.current) play("coin");
    previousStep.current = step;
  }, [isHost, step]);

  if (run?.captured) return <Captured isHost={isHost} />;

  /** 主催者が押して、追跡を始める。やり直しにも使う。 */
  const start = async () => {
    enableSound();
    await startChaseAction();
    await reload();
  };

  const stage = (
    <ChaseStage distance={distance} moving={chasing}>
      <style>{KEYFRAMES}</style>
      {count !== null && <Shout key={count}>{count}</Shout>}
      {chasing && distance <= 0 && <Shout>せーの!!</Shout>}
    </ChaseStage>
  );
  const meter = (
    <p className="text-2xl font-black">
      クマまで
      <span className="mx-2 text-5xl text-amber-300 tabular-nums">
        {distance}
      </span>
      m
    </p>
  );

  if (seat) {
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-3">
        {/* 追跡中は、操作ボタンまで1画面に収めるため、舞台はテレビに任せる */}
        {!chasing && stage}
        {meter}
        {run && count === null ? (
          <Player
            // やり直したら、画面の中の数も最初からにする
            key={run.runId}
            seat={seat}
            runId={run.runId}
            distance={distance}
            initialScore={
              state.seats.find((item) => item.seat === seat)?.score ?? 0
            }
            toServer={toServer}
            reload={reload}
          />
        ) : (
          <p className="rounded-2xl bg-black/40 px-5 py-3 font-bold">
            あなたは「{ROLES[seat].name}」。{ROLES[seat].guide}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="grid w-full max-w-6xl items-start gap-4 lg:grid-cols-[2fr_1fr]">
      {stage}
      <div className="flex flex-col items-center gap-3">
        {meter}
        {SEATS.map((item) => (
          <Gauge key={item} seat={item} value={progressOf(state, item)} />
        ))}
        {run ? (
          <>
            <button
              type="button"
              onClick={() => void forceChase().then(reload)}
              className="rounded-full border border-amber-200/60 px-4 py-2 text-sm"
            >
              {distance > 0 ? "一気に追いつく" : "網を成功にする"}
              (主催者用)
            </button>
            <button type="button" onClick={start} className="text-sm underline">
              最初からやり直す
            </button>
          </>
        ) : (
          <button type="button" onClick={start} className={PRIMARY_BUTTON}>
            追跡スタート
          </button>
        )}
      </div>
    </div>
  );
}
