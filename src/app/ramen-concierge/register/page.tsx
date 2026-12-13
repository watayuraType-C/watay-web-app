/**
 * ラーメンの登録(`/ramen-concierge/register`)。会話の処理は、まだ作っていない。
 */
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import { CharacterBubble, ChatScreen } from "../_components/chat-screen";

/**
 * ラーメンの登録の画面の枠と、準備中の案内を表示する。
 */
export default async function RamenRegisterPage() {
  await requireRamenUser();

  return (
    <ChatScreen title="登録" mood="waiting">
      <CharacterBubble>
        食べたラーメンを教えてね。いまは準備中だよ。
      </CharacterBubble>
    </ChatScreen>
  );
}
