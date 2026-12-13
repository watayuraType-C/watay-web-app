/**
 * 登録の画面(`/ramen-concierge/register`)。
 */
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import { RegisterChat } from "./register-chat";

/**
 * 権限を確認して、登録の会話を表示する。
 */
export default async function RamenRegisterPage() {
  await requireRamenUser();
  return <RegisterChat />;
}
