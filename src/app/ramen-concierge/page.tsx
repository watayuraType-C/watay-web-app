/**
 * `/ramen-concierge`。URLを短く入力しても開けるように、トップ画面へ移す。
 */
import { redirect } from "next/navigation";
import { RAMEN_CONCIERGE } from "@/features/registry";

/**
 * ラーメンコンシェルジュのトップ画面へ送る。権限の確認は、移動先で行う。
 */
export default function RamenConciergeIndexPage() {
  redirect(RAMEN_CONCIERGE.path);
}
