/**
 * 挑戦3の、流行語ランキング。スマホでも伏せ字の番号が読めるように、画像ではなく画面の部品で作る。
 * 伏せ字の言葉は答えの手がかりなので、ここ(ブラウザに送るコード)には書かない。
 */

/** 上位3つ。`length` は伏せ字の文字数、`numbered` は丸数字を置く位置と、その番号。 */
const TOP_RANKS = [
  {
    rank: 1,
    length: 4,
    numbered: { position: 3, mark: "②" },
    frame: "border-rose-500",
    band: "bg-rose-500",
  },
  {
    rank: 2,
    length: 5,
    numbered: { position: 4, mark: "③" },
    frame: "border-amber-400",
    band: "bg-amber-400",
  },
  {
    rank: 3,
    length: 2,
    numbered: { position: 2, mark: "①" },
    frame: "border-sky-400",
    band: "bg-sky-400",
  },
] as const;

/** 伏せ字を表示する。丸数字の文字は、金色にして目立たせる。 */
function HiddenWord({
  length,
  numbered,
}: {
  length: number;
  numbered: { position: number; mark: string };
}) {
  // 丸を1つずつ読み上げると分かりにくいので、まとめて1つの言葉として読み上げる
  const label = Array.from({ length }, (_, i) =>
    i + 1 === numbered.position ? numbered.mark : "○",
  ).join("");

  return (
    <span
      role="img"
      aria-label={label}
      className="flex justify-center gap-1 rounded-xl bg-neutral-900 px-2 py-3"
    >
      {Array.from({ length }, (_, i) =>
        i + 1 === numbered.position ? (
          <span
            key={i}
            className="flex size-9 shrink-0 sm:size-8 items-center justify-center rounded-full bg-amber-300 text-xl font-black text-neutral-900 shadow-[0_0_14px_4px_rgb(252_211_77/0.8)]"
          >
            {/* 丸の中に数字だけを置く(丸数字の文字は、小さくて読みにくいため) */}
            {"①②③".indexOf(numbered.mark) + 1}
          </span>
        ) : (
          <span
            key={i}
            className="size-9 shrink-0 sm:size-8 rounded-full border-4 border-white"
          />
        ),
      )}
    </span>
  );
}

/** 上位3つを表示する。狭い画面では縦に、広い画面では横に並べる。 */
export function RankingBoard() {
  return (
    <section className="oto-washi w-full p-4 sm:p-6">
      <h2 className="oto-display text-lg sm:text-2xl">
        中高生が選ぶ
        <span className="block text-3xl text-rose-600 sm:ml-2 sm:inline sm:text-4xl">
          2026年の流行語
        </span>
      </h2>

      <ol className="mt-5 grid gap-4 sm:grid-cols-3">
        {TOP_RANKS.map((item) => (
          <li
            key={item.rank}
            // 3位、2位、1位の順に現れて、期待を高める
            className={`oto-in overflow-hidden rounded-2xl border-4 bg-white ${item.frame} ${
              item.rank === 1 ? "shadow-[0_0_30px_6px_rgb(244_63_94/0.5)]" : ""
            }`}
            style={{ ["--i" as string]: 17 - item.rank * 5 }}
          >
            <p className={`py-1 text-xl font-black text-white ${item.band}`}>
              {item.rank === 1 && (
                <span
                  aria-hidden="true"
                  className="inline-block animate-[oto-bob_0.9s_ease-in-out_infinite]"
                >
                  👑
                </span>
              )}
              {item.rank}位
            </p>
            <div className="p-3">
              <HiddenWord length={item.length} numbered={item.numbered} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
