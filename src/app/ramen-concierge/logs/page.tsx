/**
 * 記録の管理(`/ramen-concierge/logs`)。会話の処理は、まだ作っていない。
 */
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import { CharacterBubble, ChatScreen } from "../_components/chat-screen";

/**
 * 記録の管理の画面の枠と、準備中の案内を表示する。
 */
export default async function RamenLogsPage() {
  await requireRamenUser();

  return (
    <ChatScreen title="記録の管理" mood="plain">
      <CharacterBubble>
        食べた記録はここに並ぶよ。いまは準備中だよ。
      </CharacterBubble>
    </ChatScreen>
  );
}
