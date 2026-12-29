/**
 * RANKITO のロゴ。1文字ずつのカードを、右へ行くほど高く並べて、「小さい順に並べる」ゲームを表す。
 */

/** ロゴの文字と、傾き(度)。手で並べたように、少しずつ変える。 */
const LETTERS = [
  ["R", -5],
  ["A", 3],
  ["N", -3],
  ["K", 4],
  ["I", -4],
  ["T", 3],
  ["O", -2],
] as const;

/** 大きさごとの、カードのクラスと、1文字ごとに上げる高さ(px)。 */
const SIZES = {
  small: {
    card: "h-7 w-5 rounded-[5px] border text-base",
    gap: "gap-0.5",
    rise: 1,
  },
  large: {
    card: "h-16 w-11 rounded-xl border-2 text-4xl shadow-[0_4px_0_#2a211c]",
    gap: "gap-1",
    rise: 5,
  },
};

/** ロゴを表示する。飾りなので読み上げず、名前は、置く側が付ける。 */
export function Logo({ size }: { size: keyof typeof SIZES }) {
  const { card, gap, rise } = SIZES[size];
  return (
    <span aria-hidden className={`flex ${gap}`}>
      {LETTERS.map(([letter, tilt], index) => (
        <span
          key={letter}
          className={`flex items-center justify-center border-[#2a211c] bg-[#fffaf0] font-black leading-none ${card}`}
          style={{
            // 1枚おきに色を変えて、赤と黒のトランプのような調子にする
            color: index % 2 === 0 ? "var(--rk-suit)" : "#2a211c",
            transform: `translateY(${(3 - index) * rise}px) rotate(${tilt}deg)`,
          }}
        >
          {letter}
        </span>
      ))}
    </span>
  );
}
