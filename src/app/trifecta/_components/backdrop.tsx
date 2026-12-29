/**
 * 画面の背景。カラーモードごとの図形(円・リング・ひし形・三角形・六角形・四角・帯)を、
 * グラデーションにして大きくぼかして重ね、細い格子と、周辺をわずかに暗くする効果を足している。
 * 画像は使わず、すべてCSSで描く。
 */
import type { CSSProperties } from "react";
import type { ThemeId } from "@/features/trifecta/themes";
import { THEME_STYLES, type Shape, type ShapeKind } from "./theme-styles";

/** 図形の色の名前を、CSS 変数にする。 */
const colorVar = (key: Shape["fill"][number]) => `var(--tf-${key})`;

/** 種類ごとの、切り抜きの形。円・四角・帯・リングは、角丸や枠線で作るので、ここには無い。 */
const CLIP: Partial<Record<ShapeKind, string>> = {
  diamond: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)",
  triangle: "polygon(50% 0, 100% 100%, 0 100%)",
  hex: "polygon(25% 6%, 75% 6%, 100% 50%, 75% 94%, 25% 94%, 0 50%)",
};

/**
 * 図形の位置から、ゆっくり漂う向きと量を決める。
 * 乱数は、描画のたびに値が変わってしまうので使わず、位置から毎回同じ値を計算する。
 */
function drift(shape: Shape, index: number) {
  const sign = index % 2 === 0 ? 1 : -1;
  return {
    dx: `${sign * (3 + ((shape.x * 7 + shape.y * 3) % 5))}vmin`,
    dy: `${-sign * (2 + ((shape.x * 3 + shape.y * 5) % 6))}vmin`,
    dr: `${sign * (6 + (shape.size % 9))}deg`,
    dur: `${22 + ((shape.x + shape.y + shape.size) % 14)}s`,
  };
}

/** 図形1つ。ぼかしを掛ける外側と、形に切り抜く内側を、分けている(同じ要素だと、ぼかしの縁が切り取られるため)。 */
function ShapeLayer({ shape, index }: { shape: Shape; index: number }) {
  const { kind, x, y, size, rotate, fill, blur, opacity } = shape;
  const d = drift(shape, index);
  const width = size;
  const height = kind === "bar" ? size * 0.26 : size;

  const inner: CSSProperties = {
    width: "100%",
    height: "100%",
    clipPath: CLIP[kind],
    borderRadius:
      kind === "circle" || kind === "ring"
        ? "50%"
        : kind === "bar"
          ? "999px"
          : kind === "square"
            ? "14%"
            : undefined,
    // リングは、塗りつぶさずに、太い枠線だけを描く
    ...(kind === "ring"
      ? {
          border: `${size * 0.14}vmin solid ${colorVar(fill[0])}`,
          background: "transparent",
        }
      : {
          backgroundImage: `linear-gradient(135deg, ${colorVar(fill[0])}, ${colorVar(fill[1])})`,
        }),
  };

  return (
    <div
      className="tf-drift absolute will-change-transform"
      style={
        {
          left: `calc(${x}% - ${width / 2}vmin)`,
          top: `calc(${y}% - ${height / 2}vmin)`,
          width: `${width}vmin`,
          height: `${height}vmin`,
          filter: `blur(${blur}px)`,
          opacity,
          "--r": `${rotate}deg`,
          "--dx": d.dx,
          "--dy": d.dy,
          "--dr": d.dr,
          "--dur": d.dur,
          transform: `rotate(${rotate}deg)`,
        } as CSSProperties
      }
    >
      <div style={inner} />
    </div>
  );
}

/**
 * 画面全体の背景を描く。クリックなどの操作は通す(`pointer-events-none`)。
 * モードが変わったら、作り直して、ふわっと現れる。
 */
export function Backdrop({ theme }: { theme: ThemeId }) {
  const { shapes } = THEME_STYLES[theme];
  return (
    <div
      key={theme}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ animation: "trifecta-fade 0.9s ease-out both" }}
    >
      {shapes.map((shape, index) => (
        <ShapeLayer key={index} shape={shape} index={index} />
      ))}
      {/* 細い格子。幾何学的な印象を足す */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, color-mix(in srgb, var(--tf-text) 5%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--tf-text) 5%, transparent) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage:
            "radial-gradient(ellipse at 50% 30%, #000 20%, transparent 75%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at 50% 30%, #000 20%, transparent 75%)",
        }}
      />
      {/* 周辺を、わずかに暗くして、中央に目が行くようにする */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 40%, transparent 55%, color-mix(in srgb, var(--tf-text) 10%, transparent) 100%)",
        }}
      />
    </div>
  );
}
