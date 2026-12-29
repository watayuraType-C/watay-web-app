/**
 * 色のコントラスト比の計算。カラーモードの文字が読めるかを、テストで確かめるために使う。
 */

/** `#rrggbb` を、0〜1 の赤・緑・青にする。 */
function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255) as [
    number,
    number,
    number,
  ];
}

/** 色の明るさ(相対輝度。WCAG の定義)。 */
function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 2色のコントラスト比(1〜21)。 */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** `a` を、`b` の上に、`alpha`(0〜1)の濃さで重ねた色。半透明のカードの上の文字を、見積もるため。 */
export function over(a: string, b: string, alpha: number): string {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  const mix = (x: number, y: number) =>
    Math.round((x * alpha + y * (1 - alpha)) * 255);
  return (
    "#" +
    [mix(ar, br), mix(ag, bg), mix(ab, bb)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}
