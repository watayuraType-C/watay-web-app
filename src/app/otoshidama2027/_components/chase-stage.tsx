/**
 * 挑戦5のスマホの舞台。流れる道路の上で、追いかけるバイクが障害物を跳び越え、先をクマが逃げる。
 */
import Image from "next/image";
import type { ReactNode } from "react";
import {
  type Level,
  LEVELS,
  type Obstacle,
  PLAYER_X,
  travelled,
} from "@/features/otoshidama2027/chase";

/** ジャンプの頂点の高さ(舞台の高さに対する%)。 */
const JUMP_HEIGHT = 42;

/** 地面の位置(舞台の下からの%)。 */
const GROUND = 6;

/** 道路の画像1枚の幅を、舞台の幅を100とした長さで表したもの。 */
const ROAD_WIDTH = 133;

/** 舞台に置く画像。 */
function Sprite({
  name,
  alt,
  left,
  bottom,
  width,
}: {
  name: string;
  alt: string;
  left: number;
  bottom: number;
  width: number;
}) {
  return (
    <Image
      src={`/otoshidama2027/chase-${name}.webp`}
      alt={alt}
      width={800}
      height={700}
      unoptimized
      loading="eager"
      draggable={false}
      className="absolute h-auto"
      // 左端ではなく中心の位置で指定して、当たり判定の位置と合わせる
      style={{
        left: `${left - width / 2}%`,
        bottom: `${bottom}%`,
        width: `${width}%`,
      }}
    />
  );
}

/** 走り始めから `ms` 後の舞台を表示する。`height` はジャンプの高さ(0〜1)。 */
export function ChaseStage({
  level,
  course,
  ms,
  height,
  children,
}: {
  level: Level;
  course: Obstacle[];
  ms: number;
  height: number;
  children?: ReactNode;
}) {
  const position = travelled(level, ms);
  const progress = Math.min(ms / LEVELS[level].durationMs, 1);
  const scroll = position % (ROAD_WIDTH * 2);

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-4 border-white/20 bg-slate-900 shadow-2xl shadow-black/50">
      {/* 同じ背景を左右反転して交互に並べると、つなぎ目が目立たずに流し続けられる */}
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className={`absolute inset-y-0 ${i % 2 ? "-scale-x-100" : ""}`}
          style={{
            left: `${i * ROAD_WIDTH - scroll}%`,
            width: `${ROAD_WIDTH + 0.5}%`,
          }}
        >
          <Image
            src="/otoshidama2027/chase-road.webp"
            alt=""
            fill
            unoptimized
            loading="eager"
            className="object-cover"
          />
        </div>
      ))}
      {/* ゴールが近づくほど、クマが大きく(近く)見える */}
      <Sprite
        name="bear"
        alt="バイクで逃げるクマ"
        left={86}
        bottom={34 - progress * 14}
        width={18 + progress * 12}
      />
      <Sprite
        name="hero"
        alt="追いかけるバイク"
        left={PLAYER_X}
        bottom={GROUND + height * JUMP_HEIGHT}
        width={30}
      />
      {course.map(({ at, kind }) => {
        const left = PLAYER_X + at - position;
        return left > -10 && left < 110 ? (
          <Sprite
            key={at}
            name={kind}
            alt="障害物"
            left={left}
            bottom={GROUND}
            width={10}
          />
        ) : null;
      })}
      <div className="absolute inset-x-0 top-0 h-2 bg-black/50">
        <div
          className="h-full bg-amber-300"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
