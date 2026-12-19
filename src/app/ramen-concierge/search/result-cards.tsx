/**
 * 提案の結果を、店ごとのカードで表示する。参照元と、Google の検索候補も添える。
 */
import type {
  Recommendation,
  RecommendationCard,
} from "@/features/ramen/recommend";
import type { Taste } from "@/features/ramen/schema";
import { CharacterBubble } from "../_components/chat-screen";

/** 提案が成功したときの結果。 */
type Success = Extract<Recommendation, { status: "ok" }>;

/** 好みへの合い方の、表示名と色。 */
const MATCH_LEVELS = {
  high: { label: "かなり合う", className: "bg-orange-500 text-slate-950" },
  medium: { label: "まあまあ合う", className: "bg-amber-300 text-slate-950" },
  low: { label: "ちょっと違うかも", className: "bg-slate-600 text-white" },
} as const;

/** 1〜5の強さを、「●●●○○」の形で表示する。 */
function Level({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt>{label}</dt>
      <dd
        aria-label={`5段階の${value}`}
        className="tracking-widest text-orange-300"
      >
        {"●".repeat(value)}
        <span className="text-slate-600">{"●".repeat(5 - value)}</span>
      </dd>
    </div>
  );
}

/**
 * 味の見込みを表示する。分からない項目(null)は、表示しない。
 * 店の最新の情報ではなく、調べた内容からの推定なので、そう明記する。
 */
function TasteSummary({ taste }: { taste: Taste }) {
  const levels = [
    ["濃さ", taste.richness],
    ["塩味", taste.saltiness],
    ["油", taste.oiliness],
  ] as const;
  const tags = [
    taste.ramenType,
    taste.noodleThickness && `${taste.noodleThickness}麺`,
  ];
  const shown = tags.filter((tag): tag is string => Boolean(tag));
  const hasAny = shown.length > 0 || levels.some(([, v]) => v !== null);
  if (!hasAny) {
    return (
      <p className="text-xs text-slate-400">味の情報は、見つからなかったよ。</p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-slate-400">味の見込み(推定)</p>
      {shown.length > 0 && (
        <p className="flex flex-wrap gap-1">
          {shown.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-slate-700 px-2 py-0.5 text-xs"
            >
              {tag}
            </span>
          ))}
        </p>
      )}
      <dl className="flex flex-col gap-1 text-sm">
        {levels.map(
          ([label, value]) =>
            value !== null && <Level key={label} label={label} value={value} />,
        )}
      </dl>
    </div>
  );
}

/** 店1件分のカード。 */
function ShopCard({ card }: { card: RecommendationCard }) {
  const match = MATCH_LEVELS[card.matchLevel];
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-orange-400/60 bg-slate-900 p-4">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-bold">{card.name}</h2>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${match.className}`}
        >
          {match.label}
        </span>
      </div>
      <p className="text-sm">🚗 車で約{card.driveMinutes}分</p>
      <p className="text-sm">{card.reason}</p>
      <TasteSummary taste={card.expectedTaste} />
      {card.caution && (
        <p className="rounded-lg bg-slate-800 p-2 text-sm">⚠ {card.caution}</p>
      )}
      <a
        href={card.mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-lg border border-orange-400 px-3 py-2 text-center text-sm hover:bg-orange-500 hover:text-slate-950"
      >
        Google マップで開く
      </a>
    </li>
  );
}

/**
 * 一言のあいさつ、店のカード、参照元、Google の検索候補を順に表示する。
 */
export function ResultCards({ result }: { result: Success }) {
  return (
    <>
      <CharacterBubble>{result.summary}</CharacterBubble>
      {result.cards.map((card) => (
        <ShopCard key={card.placeId} card={card} />
      ))}
      <li className="flex flex-col gap-2 text-sm">
        {result.sources.length > 0 && (
          <>
            <p className="font-bold">参照元</p>
            <ul className="flex flex-wrap gap-x-3 gap-y-1">
              {result.sources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {source.title}
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
        {result.suggestions.map((html, index) => (
          <iframe
            key={index}
            title="Google の検索候補"
            // 外部の HTML なので、スクリプトは動かさず、リンクを新しいタブで開くことだけを許す
            sandbox="allow-popups allow-popups-to-escape-sandbox"
            srcDoc={`<base target="_blank">${html}`}
            className="h-16 w-full shrink-0 rounded-lg border-0"
          />
        ))}
        <p className="text-xs text-slate-400">
          店の情報は Google マップのものです。
        </p>
      </li>
    </>
  );
}
