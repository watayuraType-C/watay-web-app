/**
 * ラーメン屋の検索(`/ramen-concierge/search`)。会話の処理は、まだ作っていない。
 */
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import { CharacterBubble, ChatScreen } from "../_components/chat-screen";

/**
 * ラーメン屋の検索の画面の枠と、準備中の案内を表示する。
 */
export default async function RamenSearchPage() {
  await requireRamenUser();

  return (
    <ChatScreen title="探す" mood="waiting">
      <CharacterBubble>
        好みに合うお店を探すね。いまは準備中だよ。
      </CharacterBubble>
    </ChatScreen>
  );
}
