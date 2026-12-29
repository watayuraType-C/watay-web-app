/**
 * アニメーションを使ってよいかの判定。
 */

/** 「動きを減らす」設定(OSの設定)が有効かを返す。有効な人には、アニメーションを使わない。 */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
