/**
 * 正解発表の演出の強さ。的中の種類(点数)が高いほど、派手にする。
 */
import type { HitType } from "@/features/trifecta/scoring";

/** 1つの種類の演出の設定。 */
export type Effect = {
  /** 紙吹雪の枚数。0なら降らせない。 */
  confetti: number;
  /** 画面全体が、一瞬白く光るか。 */
  flash: boolean;
  /** 種類名の周りの光り方。 */
  glow: boolean;
  /** 種類名の文字の大きさ(Tailwind のクラス)。 */
  titleClass: string;
  /** 種類名の色(Tailwind のクラス)。 */
  titleColor: string;
};

/**
 * 種類ごとの演出。サンレンタンが最大で、はずれは演出なし。
 * 点数と同じ順(6 > 4 > 3 > 2 > 1)に、強くしている。
 */
export const EFFECTS: Record<HitType, Effect> = {
  SANRENTAN: {
    confetti: 90,
    flash: true,
    glow: true,
    titleClass: "text-5xl",
    titleColor: "text-amber-300",
  },
  SANRENPUKU: {
    confetti: 50,
    flash: false,
    glow: true,
    titleClass: "text-4xl",
    titleColor: "text-amber-300",
  },
  NIRENTAN: {
    confetti: 24,
    flash: false,
    glow: true,
    titleClass: "text-3xl",
    titleColor: "text-amber-200",
  },
  PUKUPUKU: {
    confetti: 0,
    flash: false,
    glow: true,
    titleClass: "text-2xl",
    titleColor: "text-amber-100",
  },
  TAN: {
    confetti: 0,
    flash: false,
    glow: false,
    titleClass: "text-2xl",
    titleColor: "text-slate-100",
  },
  NONE: {
    confetti: 0,
    flash: false,
    glow: false,
    titleClass: "text-xl",
    titleColor: "text-slate-300",
  },
};

/**
 * 発表の各段階が始まる時刻(ミリ秒)。
 * 順に、3位 → 2位 → 1位 → 自分の結果。1位の前は、間を長く取って、期待をためる。
 */
export const STEP_TIMES_MS = [700, 2200, 4200, 6700] as const;

/** 全部の段階が終わった状態(自分の結果まで表示)の番号。 */
export const FINAL_STEP = STEP_TIMES_MS.length;

/** 「動きを減らす」設定(OSの設定)が有効かを返す。有効な人には、アニメーションを使わない。 */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** 演出を見た回かを記録する場所の名前。同じ端末で、リロードのたびに演出が流れないようにする。 */
const seenKey = (roundId: string) => `trifecta:revealed:${roundId}`;

/** この端末で、その回の演出をすでに見たか。 */
export function hasSeenReveal(roundId: string): boolean {
  try {
    return window.sessionStorage.getItem(seenKey(roundId)) === "1";
  } catch {
    // 記録を読めない環境(プライベートモードなど)では、毎回流す
    return false;
  }
}

/** その回の演出を見たと記録する。 */
export function markRevealSeen(roundId: string): void {
  try {
    window.sessionStorage.setItem(seenKey(roundId), "1");
  } catch {
    // 記録できなくても、演出には影響しない
  }
}
