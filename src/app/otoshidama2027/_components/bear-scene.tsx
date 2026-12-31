/**
 * 挑戦2の舞台。クマの様子ごとの絵と、その上に重ねる演出を表示する。
 */
import Image from "next/image";
import type { ReactNode } from "react";
import type { BearPhase } from "@/features/otoshidama2027/bear";

/** 舞台に出せる様子。`escape` は、最後のバイクで逃げる場面。 */
export type Scene = BearPhase | "escape";

/** 絵の一覧。 */
const PICTURES = [
  { name: "sleep", alt: "お年玉の袋を抱えて寝ているクマ" },
  { name: "peek", alt: "片目を開けたクマ" },
  { name: "wake", alt: "起きて怒っているクマ" },
  { name: "escape", alt: "お年玉を背負って、バイクで逃げるクマ" },
] as const;

/** 様子ごとに、どの絵を出すか。 */
const PICTURE_OF: Record<Scene, (typeof PICTURES)[number]["name"]> = {
  countdown: "sleep",
  sleeping: "sleep",
  peeking: "peek",
  awake: "wake",
  escape: "escape",
};

/**
 * 挑戦2と5で使う演出の動き。`Shout` や `Confetti` を使う画面では、これも読み込む。
 * shake は揺れ、float は「Z」が浮かぶ、fall は紙吹雪が落ちる、pop は文字が飛び出す動き。
 */
export const KEYFRAMES = `
@keyframes bear-shake { 0%,100% { translate: 0 0 } 25% { translate: -8px 4px } 75% { translate: 8px -4px } }
@keyframes bear-float { 0% { opacity: 0; translate: 0 20px; scale: .6 } 30% { opacity: 1 } 100% { opacity: 0; translate: 30px -60px; scale: 1.3 } }
@keyframes bear-fall { from { translate: 0 -10vh; rotate: 0deg } to { translate: 0 110vh; rotate: 540deg } }
@keyframes bear-pop { 0% { scale: .2; opacity: 0 } 70% { scale: 1.15; opacity: 1 } 100% { scale: 1 } }
@keyframes bear-zoom { from { scale: 1 } to { scale: 1.18 } }
`;

/** 舞台に大きく重ねる文字。 */
export function Shout({ children }: { children: ReactNode }) {
  return (
    <p
      // 絵の上でも読めるように、白い文字に濃いふちを付ける
      className="animate-[bear-pop_0.35s_ease-out] text-[clamp(2.5rem,9cqw,6rem)] leading-tight font-black text-white [-webkit-text-stroke:2px_#7f1d1d] [text-shadow:0_6px_0_#7f1d1d,0_0_24px_#000]"
    >
      {children}
    </p>
  );
}

/** 紙吹雪の代わりに、お年玉とお金の絵文字を降らせる。 */
export function Confetti() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          className="absolute top-0 animate-[bear-fall_linear_infinite] text-3xl"
          // 位置と速さを、番号からばらけさせる(乱数だと、描き直すたびに動いてしまうため)
          style={{
            left: `${(i * 37) % 100}%`,
            animationDuration: `${2 + (i % 5) * 0.4}s`,
            animationDelay: `${(i % 9) * -0.35}s`,
          }}
        >
          {["🧧", "💰", "✨", "🎊"][i % 4]}
        </span>
      ))}
    </div>
  );
}

/** クマの舞台を表示する。`children` は、絵の中央に重ねる。 */
export function BearScene({
  scene,
  children,
}: {
  scene: Scene;
  children?: ReactNode;
}) {
  const shown = PICTURE_OF[scene];
  return (
    <div
      className={`@container relative aspect-video w-full overflow-hidden rounded-2xl border-4 bg-slate-900 shadow-2xl shadow-black/50 ${
        scene === "awake"
          ? "animate-[bear-shake_0.25s_linear_infinite] border-red-500"
          : scene === "peeking"
            ? "border-amber-300"
            : "border-white/20"
      }`}
    >
      <style>{KEYFRAMES}</style>
      {/* 切り替えた瞬間に絵が出るように、全部を先に読み込んで重ねておく */}
      {PICTURES.map((picture) => (
        <Image
          key={picture.name}
          src={`/otoshidama2027/bear-${picture.name}.webp`}
          alt={picture.name === shown ? picture.alt : ""}
          fill
          unoptimized
          loading="eager"
          className={`object-cover ${picture.name === shown ? "" : "opacity-0"} ${
            picture.name === "escape" && shown === "escape"
              ? "animate-[bear-zoom_6s_ease-in_forwards]"
              : ""
          }`}
        />
      ))}
      {(scene === "sleeping" || scene === "countdown") &&
        [0, 1, 2].map((i) => (
          <span
            key={i}
            aria-hidden="true"
            className="absolute top-[22%] left-[55%] animate-[bear-float_2.4s_ease-out_infinite] text-[6cqw] font-black text-sky-200 opacity-0"
            style={{ animationDelay: `${i * 0.8}s` }}
          >
            Z
          </span>
        ))}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
