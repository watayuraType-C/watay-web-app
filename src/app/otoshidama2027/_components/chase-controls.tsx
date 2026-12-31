/**
 * 挑戦5の、参加者ごとの操作。遅れが出ないように、当たり外れはこの端末の中で判定する。
 * どれも、成功で `onPoint(1)`、失敗で `onPoint(-1)` を呼ぶ。
 */
"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/** 操作の部品が受け取るもの。 */
type ControlProps = { onPoint: (delta: number) => void };

/** エンジン役。ボタンを連打する。 */
export function EngineControl({ onPoint }: ControlProps) {
  return (
    <button
      type="button"
      // 指を離すのを待たずに数えると、速い連打も取りこぼさない
      onPointerDown={() => onPoint(1)}
      className="size-56 touch-manipulation rounded-full border-8 border-amber-100 bg-red-600 text-4xl font-black text-white shadow-2xl shadow-black/50 select-none active:scale-90 active:bg-red-400"
    >
      アクセル!
    </button>
  );
}

/** 障害物が上から下まで落ちる時間(ミリ秒)。 */
const FALL_MS = 1600;

/** ハンドル役。落ちてくる障害物と、違う側にいればよけられる。 */
export function HandleControl({ onPoint }: ControlProps) {
  const [side, setSide] = useState(0);
  const [obstacle, setObstacle] = useState({ id: 0, side: 1 });
  const [hit, setHit] = useState<boolean | null>(null);
  // 落ち切った瞬間の位置と、最新の関数を使うために、ref に持つ
  const sideRef = useRef(side);
  const pointRef = useRef(onPoint);
  useEffect(() => {
    sideRef.current = side;
    pointRef.current = onPoint;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      const crashed = sideRef.current === obstacle.side;
      pointRef.current(crashed ? -1 : 1);
      setHit(crashed);
      setObstacle({ id: obstacle.id + 1, side: Math.random() < 0.5 ? 0 : 1 });
    }, FALL_MS);
    return () => clearTimeout(timer);
  }, [obstacle]);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="relative h-56 w-full overflow-hidden rounded-2xl border-2 border-white/20 bg-slate-700">
        <style>{`@keyframes chase-drop { from { top: -25% } to { top: 68% } }`}</style>
        <div className="absolute inset-y-0 left-1/2 border-l-4 border-dashed border-white/40" />
        <Image
          key={obstacle.id}
          src={`/otoshidama2027/chase-${obstacle.id % 2 ? "rock" : "cone"}.webp`}
          alt={`${obstacle.side ? "右" : "左"}から障害物`}
          width={240}
          height={240}
          unoptimized
          className="absolute h-16 w-1/2 object-contain"
          style={{
            left: `${obstacle.side * 50}%`,
            animation: `chase-drop ${FALL_MS}ms linear forwards`,
          }}
        />
        <Image
          src="/otoshidama2027/chase-hero.webp"
          alt="自分のバイク"
          width={800}
          height={700}
          unoptimized
          className="absolute bottom-1 h-20 w-1/2 object-contain transition-[left] duration-100"
          style={{ left: `${side * 50}%` }}
        />
      </div>
      <p className="h-6 font-black">
        {hit === null ? "" : hit ? "💥 ぶつかった!" : "✨ よけた!"}
      </p>
      <div className="grid w-full grid-cols-2 gap-3">
        {["◀ 左", "右 ▶"].map((label, i) => (
          <button
            key={label}
            type="button"
            onPointerDown={() => setSide(i)}
            aria-pressed={side === i}
            className="touch-manipulation rounded-2xl border-4 border-amber-200 py-6 text-2xl font-black select-none aria-pressed:bg-amber-300 aria-pressed:text-red-950"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** 的が消えるまでの時間(ミリ秒)。 */
const TARGET_MS = 1700;

/** 見張り役。現れる物を、消える前にタップする。 */
export function LookoutControl({ onPoint }: ControlProps) {
  const [target, setTarget] = useState({ id: 0, x: 40, y: 40 });
  const pointRef = useRef(onPoint);
  useEffect(() => {
    pointRef.current = onPoint;
  });

  /** 次の的を、ばらばらの位置に出す。 */
  const next = (id: number) =>
    setTarget({
      id: id + 1,
      x: Math.random() * 72,
      y: Math.random() * 70,
    });

  useEffect(() => {
    const timer = setTimeout(() => {
      pointRef.current(-1);
      next(target.id);
    }, TARGET_MS);
    return () => clearTimeout(timer);
  }, [target]);

  return (
    <div className="relative h-72 w-full overflow-hidden rounded-2xl border-2 border-white/20 bg-slate-800">
      <button
        key={target.id}
        type="button"
        aria-label="撃ち落とす"
        onPointerDown={() => {
          onPoint(1);
          next(target.id);
        }}
        className="absolute size-20 touch-manipulation animate-pulse select-none"
        style={{ left: `${target.x}%`, top: `${target.y}%` }}
      >
        <Image
          src={`/otoshidama2027/chase-${target.id % 2 ? "pochi" : "banana"}.webp`}
          alt=""
          fill
          unoptimized
          className="object-contain"
        />
      </button>
    </div>
  );
}
