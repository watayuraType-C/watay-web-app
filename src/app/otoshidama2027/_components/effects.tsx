/**
 * 紙吹雪、小判、火花などの粒を、全画面に1枚だけ置いた canvas に描く仕組み。
 * 部品からは `burst` や `celebrate` を呼ぶだけでよい。粒が無い間は、描画を止めて電池を使わない。
 */
"use client";

import { useEffect, useRef } from "react";
import { enableSound } from "./bear-sounds";

/** 粒の種類。 */
type Kind = "confetti" | "coin" | "spark";

/** 1つの粒。速さは1秒あたりのピクセル。 */
type Particle = {
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  age: number;
  life: number;
  color: string;
};

/** 紙吹雪の色。お正月らしい紅白と金を中心にする。 */
const COLORS = [
  "#ef4444",
  "#fcd34d",
  "#ffffff",
  "#f59e0b",
  "#fb7185",
  "#34d399",
];

/** 古いスマホでも重くならないように、同時に描く粒の数を抑える。 */
const MAX_PARTICLES = 420;

/** 今、画面にある粒。 */
let particles: Particle[] = [];

/** 止まっている描画を動かす。canvas が画面にある間だけ入る。 */
let wake: (() => void) | null = null;

/** 範囲の中の乱数。 */
const between = (min: number, max: number) => min + Math.random() * (max - min);

/** 「動きを減らす」設定の人には、粒を出さない。 */
const isCalm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 粒を足す。 */
function add(next: Particle[]) {
  if (!wake || isCalm()) return;
  particles = [...particles, ...next].slice(-MAX_PARTICLES);
  wake();
}

/** 1か所から、四方へはじけさせる。位置は画面上のピクセル。 */
export function burst(
  x: number,
  y: number,
  { count = 40, power = 520, kind = "confetti" as Kind | "mix" } = {},
): void {
  add(
    Array.from({ length: count }, (_, i) => {
      const angle = between(0, Math.PI * 2);
      const speed = power * between(0.25, 1);
      const type: Kind =
        kind === "mix" ? (["confetti", "coin", "spark"] as const)[i % 3] : kind;
      return {
        kind: type,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - power * 0.3,
        size: type === "coin" ? between(8, 15) : between(5, 11),
        spin: between(-9, 9),
        age: 0,
        life: type === "spark" ? between(0.4, 0.9) : between(1.4, 2.6),
        color: COLORS[i % COLORS.length],
      };
    }),
  );
}

/** 要素の中心から、はじけさせる。 */
export function burstFrom(
  element: Element | null,
  options?: Parameters<typeof burst>[2],
): void {
  if (!element) return;
  const box = element.getBoundingClientRect();
  burst(box.left + box.width / 2, box.top + box.height / 2, options);
}

/** 左右の下からの大砲と、上空の花火を `ms` の間続ける。止める関数を返す。 */
export function celebrate(ms = 4000): () => void {
  const shoot = () => {
    const { innerWidth: w, innerHeight: h } = window;
    for (const side of [0, 1]) {
      add(
        Array.from({ length: 16 }, (_, i) => ({
          kind: i % 3 === 0 ? ("coin" as const) : ("confetti" as const),
          x: side * w,
          y: h * 0.9,
          vx: (side ? -1 : 1) * between(0.25, 0.9) * Math.min(w, 1100),
          vy: -between(0.8, 1.5) * h,
          size: between(6, 13),
          spin: between(-9, 9),
          age: 0,
          life: between(2, 3.2),
          color: COLORS[i % COLORS.length],
        })),
      );
    }
    burst(between(0.15, 0.85) * w, between(0.12, 0.45) * h, {
      count: 34,
      power: 380,
      kind: "spark",
    });
  };
  shoot();
  const timer = setInterval(shoot, 480);
  const end = setTimeout(() => clearInterval(timer), ms);
  return () => {
    clearInterval(timer);
    clearTimeout(end);
  };
}

/** スマホを震わせる。対応していない端末(iPhone など)では、何も起きない。 */
export function vibrate(pattern: number | number[]): void {
  // 一度も触っていない画面では、ブラウザが震えを止めて警告を出すので、呼ばない
  if (navigator.userActivation?.hasBeenActive === false) return;
  navigator.vibrate?.(pattern);
}

/** 粒を1つ描く。 */
function draw(context: CanvasRenderingContext2D, p: Particle) {
  const rest = 1 - p.age / p.life;
  context.save();
  context.translate(p.x, p.y);
  context.globalAlpha = Math.min(1, rest * 3);
  // 横幅を伸び縮みさせて、ひらひら回って見せる
  const turn = Math.cos(p.age * p.spin);
  if (p.kind === "coin") {
    context.scale(Math.max(Math.abs(turn), 0.15), 1);
    context.fillStyle = "#b45309";
    context.beginPath();
    context.ellipse(0, 1.5, p.size * 0.75, p.size, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = turn > 0 ? "#fde047" : "#f59e0b";
    context.beginPath();
    context.ellipse(0, 0, p.size * 0.65, p.size * 0.9, 0, 0, Math.PI * 2);
    context.fill();
  } else if (p.kind === "spark") {
    context.globalCompositeOperation = "lighter";
    context.rotate(Math.atan2(p.vy, p.vx));
    context.fillStyle = p.color === "#ffffff" ? "#fff7cc" : p.color;
    context.fillRect(-p.size * 1.6 * rest, -1.5, p.size * 3.2 * rest, 3);
  } else {
    context.rotate(p.age * p.spin);
    context.scale(1, turn);
    context.fillStyle = p.color;
    context.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
  }
  context.restore();
}

/** 粒を描く canvas。画面を触った場所にも、小さな火花を出す。 */
export function EffectsCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    let frame = 0;
    let last = 0;

    /** 画面の大きさに合わせる。細かすぎる画面では、軽くするために2倍までにする。 */
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = window.innerWidth * ratio;
      canvas.height = window.innerHeight * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const loop = (time: number) => {
      const delta = Math.min((time - last) / 1000, 0.05);
      last = time;
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const p of particles) {
        p.age += delta;
        // 紙は空気でゆっくり、小判は重く落ちる
        p.vy +=
          (p.kind === "coin" ? 1100 : p.kind === "spark" ? 260 : 620) * delta;
        const drag = Math.exp(-(p.kind === "confetti" ? 1.5 : 0.7) * delta);
        p.vx *= drag;
        p.vy *= drag;
        p.x += p.vx * delta;
        p.y += p.vy * delta;
        if (p.age < p.life) draw(context, p);
      }
      particles = particles.filter((p) => p.age < p.life);
      frame = particles.length > 0 ? requestAnimationFrame(loop) : 0;
    };
    wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };
    /** 触った場所に火花を出す。音は、最初に触った後でないと出せないので、ここで準備する。 */
    const onTap = (event: PointerEvent) => {
      enableSound();
      burst(event.clientX, event.clientY, {
        count: 9,
        power: 230,
        kind: "spark",
      });
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", onTap);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onTap);
      wake = null;
      particles = [];
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] size-full"
    />
  );
}
