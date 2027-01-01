/**
 * 挑戦3の、流行語ランキング。スマホでも伏せ字の番号が読めるように、画像ではなく画面の部品で作る。
 * 伏せ字の言葉は答えの手がかりなので、ここ(ブラウザに送るコード)には書かない。
 */

/** 上位3つ。`length` は伏せ字の文字数、`numbered` は丸数字を置く位置と、その番号。 */
const TOP_RANKS = [
  {
    rank: 1,
    votes: 89,
    length: 4,
    numbered: { position: 3, mark: "②" },
    frame: "border-rose-500",
    band: "bg-rose-500",
    count: "text-rose-600",
  },
  {
    rank: 2,
    votes: 71,
    length: 5,
    numbered: { position: 4, mark: "③" },
    frame: "border-amber-400",
    band: "bg-amber-400",
    count: "text-amber-600",
  },
  {
    rank: 3,
    votes: 69,
    length: 2,
    numbered: { position: 2, mark: "①" },
    frame: "border-sky-400",
    band: "bg-sky-400",
    count: "text-sky-600",
  },
] as const;

/** 4位から6位。言葉も表示する。 */
const LOWER_RANKS = [
  { rank: 4, word: "メロい", votes: 65 },
  { rank: 5, word: "setlog", votes: 56 },
  { rank: 6, word: "滅", votes: 53 },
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

/** ランキング全体を表示する。上位3つは、狭い画面では縦に、広い画面では横に並べる。 */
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
            // 4〜6位のあと、3位、2位、1位の順に現れて、期待を高める
            className={`oto-in overflow-hidden rounded-2xl border-4 bg-white ${item.frame} ${
              item.rank === 1 ? "shadow-[0_0_30px_6px_rgb(244_63_94/0.5)]" : ""
            }`}
            style={{ ["--i" as string]: 24 - item.rank * 5 }}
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
            <div className="flex flex-col gap-2 p-3">
              <HiddenWord length={item.length} numbered={item.numbered} />
              <p className={`text-4xl font-black ${item.count}`}>
                {item.votes}
                <span className="text-base text-neutral-700">人</span>
              </p>
            </div>
          </li>
        ))}
      </ol>

      <ol start={4} className="mt-4 grid grid-cols-3 gap-2">
        {LOWER_RANKS.map((item) => (
          <li
            key={item.rank}
            className="oto-in rounded-xl border-2 border-emerald-300 bg-white px-1 py-2"
            style={{ ["--i" as string]: 7 - item.rank }}
          >
            <p className="text-xs font-black text-emerald-600">{item.rank}位</p>
            <p className="font-black">{item.word}</p>
            <p className="text-xl font-black text-emerald-600">
              {item.votes}
              <span className="text-xs text-neutral-700">人</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
