/**
 * 紙吹雪。CSSのアニメーションだけで、画面の上から降らせる(ライブラリは使わない)。
 */

/** 紙吹雪の色。カラーモードごとに決まっている(CSS 変数 `--tf-k1`〜`--tf-k4`。theme-styles.ts)。 */
const COLORS = ["var(--tf-k1)", "var(--tf-k2)", "var(--tf-k3)", "var(--tf-k4)"];

/**
 * 番号から、0以上1未満の、毎回同じ「ばらつきのある値」を作る。
 * Math.random() は、描画のたびに値が変わって、紙吹雪の位置が飛んでしまうので、使わない。
 */
function scatter(index: number, salt: number): number {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * `count` 枚の紙吹雪を、画面全体に降らせる。
 * 触れない(`pointer-events-none`)ので、下のボタンは、そのまま押せる。
 */
export function Confetti({ count }: { count: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
    >
      {Array.from({ length: count }, (_, i) => {
        const duration = 3 + scatter(i, 1) * 2.5;
        const delay = scatter(i, 2) * 1.4;
        return (
          <span
            key={i}
            className="absolute top-0 block rounded-[2px]"
            style={{
              background: COLORS[i % COLORS.length],
              left: `${scatter(i, 3) * 100}%`,
              width: `${6 + scatter(i, 4) * 6}px`,
              height: `${10 + scatter(i, 5) * 8}px`,
              // 横へのずれ。左右どちらにも流れる
              ["--drift" as string]: `${(scatter(i, 6) - 0.5) * 120}px`,
              animation: `trifecta-confetti ${duration}s ${delay}s ease-in both`,
            }}
          />
        );
      })}
    </div>
  );
}
