/**
 * 挑戦5の追跡の舞台。流れる道路の上に、逃げるクマと追いかける3人を表示する。
 */
import Image from "next/image";
import type { ReactNode } from "react";

/** 道路が流れる動きと、バイクが上下に揺れる動き。 */
const KEYFRAMES = `
@keyframes chase-road { from { translate: 0 0 } to { translate: -50% 0 } }
@keyframes chase-bob { 0%,100% { translate: 0 0 } 50% { translate: 0 -5px } }
`;

/**
 * 舞台を表示する。`distance`(100〜0)が小さいほど、3人のバイクがクマに近づく。
 * `moving` が false の間は、背景を止める。
 */
export function ChaseStage({
  distance,
  moving,
  children,
}: {
  distance: number;
  moving: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="@container relative aspect-video w-full overflow-hidden rounded-2xl border-4 border-white/20 bg-slate-900 shadow-2xl shadow-black/50">
      <style>{KEYFRAMES}</style>
      {/* 同じ背景を左右反転して交互に並べると、つなぎ目が目立たずに流し続けられる */}
      <div
        className="absolute inset-y-0 left-0 flex w-[400%] animate-[chase-road_6s_linear_infinite]"
        style={{ animationPlayState: moving ? "running" : "paused" }}
      >
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`relative h-full w-1/4 ${i % 2 ? "-scale-x-100" : ""}`}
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
      </div>
      <Image
        src="/otoshidama2027/chase-hero.webp"
        alt="追いかける3人のバイク"
        width={800}
        height={700}
        unoptimized
        loading="eager"
        className="absolute bottom-[4%] w-[34%] animate-[chase-bob_0.45s_ease-in-out_infinite] transition-[left] duration-700"
        // 距離100mで左端、0mでクマのすぐ後ろ
        style={{ left: `${1 + (100 - distance) * 0.3}%` }}
      />
      <Image
        src="/otoshidama2027/chase-bear.webp"
        alt="バイクで逃げるクマ"
        width={800}
        height={700}
        unoptimized
        loading="eager"
        className="absolute right-[1%] bottom-[6%] w-[33%] animate-[chase-bob_0.6s_ease-in-out_infinite]"
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
