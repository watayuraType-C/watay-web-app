/**
 * 味の特徴(taste)を、確認カードなどに表示する。
 */
import type { Taste } from "@/features/ramen/schema";

/**
 * 感想から読み取れた項目だけを、短い札にして並べる。
 */
export function TasteSummary({ taste }: { taste: Taste }) {
  const items = [
    taste.ramenType,
    taste.richness && `濃さ ${taste.richness}/5`,
    taste.saltiness && `塩味 ${taste.saltiness}/5`,
    taste.oiliness && `油 ${taste.oiliness}/5`,
    taste.noodleThickness && `麺: ${taste.noodleThickness}`,
    ...(taste.likedPoints ?? []).map((point) => `好き: ${point}`),
    ...(taste.dislikedPoints ?? []).map((point) => `苦手: ${point}`),
  ].filter((item): item is string => Boolean(item));

  if (items.length === 0) {
    return "読み取れる特徴はなかったよ";
  }

  return (
    <ul className="flex flex-wrap gap-1">
      {items.map((item, index) => (
        <li key={index} className="rounded-full bg-orange-100 px-2 text-sm">
          {item}
        </li>
      ))}
    </ul>
  );
}
