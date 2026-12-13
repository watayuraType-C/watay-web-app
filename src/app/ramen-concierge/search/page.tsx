/**
 * 検索の画面(`/ramen-concierge/search`)。
 */
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import { SearchChat } from "./search-chat";

/**
 * 権限を確認して、検索の会話を表示する。
 */
export default async function RamenSearchPage() {
  await requireRamenUser();
  return <SearchChat />;
}
