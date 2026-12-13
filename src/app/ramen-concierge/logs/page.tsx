/**
 * 記録の管理の画面(`/ramen-concierge/logs`)。自分の記録を、新しい順に表示する。
 */
import { redirect } from "next/navigation";
import type { LogView } from "@/features/ramen/logs-flow";
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import { countLogs, listLogs, PAGE_SIZE } from "@/features/ramen/repository";
import { EMPTY_TASTE, tasteSchema } from "@/features/ramen/schema";
import { getShopName } from "@/lib/places";
import { LogsChat } from "./logs-chat";

/** 登録日の表示の形。サーバーの時刻の設定に関係なく、日本の日付にする。 */
const DATE_FORMAT = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  dateStyle: "medium",
});

/**
 * 1ページ分の記録に、店名を付けて表示する。
 */
export default async function RamenLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await requireRamenUser();
  // URL は自由に書き換えられるので、正の整数でなければ1ページ目にする
  const requested = Number((await searchParams).page);
  const page = Number.isSafeInteger(requested) && requested > 0 ? requested : 1;

  const [rows, total] = await Promise.all([
    listLogs(user.id, page),
    countLogs(user.id),
  ]);
  // 最後の1件を削除した後などに、空のページが残らないようにする
  if (rows.length === 0 && page > 1) {
    redirect("/ramen-concierge/logs");
  }

  // 店名は保存できないので、表示のたびに取得する。同じ店は1回にまとめる
  const placeIds = [...new Set(rows.map((row) => row.placeId))];
  const names = new Map(
    await Promise.all(
      placeIds.map(async (id) => [id, await getShopName(id)] as const),
    ),
  );

  const logs: LogView[] = rows.map((row) => {
    const taste = tasteSchema.safeParse(row.taste);
    return {
      id: row.id,
      shopName: names.get(row.placeId) ?? null,
      dishName: row.dishName,
      rating: row.rating,
      comment: row.comment,
      taste: taste.success ? taste.data : EMPTY_TASTE,
      createdDate: DATE_FORMAT.format(row.createdAt),
    };
  });

  return (
    <LogsChat
      // ページを移ったら、修正中の状態を引き継がない
      key={page}
      logs={logs}
      page={page}
      pageCount={Math.max(1, Math.ceil(total / PAGE_SIZE))}
    />
  );
}
