/**
 * AIによる下書きの、回数の制限。どのゲームから頼んでも、合わせて数える(費用の使いすぎを防ぐため)。
 */
import { consumeRateLimit } from "@/lib/rate-limit";

/** AIに頼める回数。1人あたり、この時間のあいだに、この回数まで。 */
const DRAFT_LIMIT = 5;
const DRAFT_WINDOW_MS = 60_000;

/** 制限を超えたときに、画面に表示する文。 */
export const DRAFT_LIMIT_MESSAGE =
  "短い時間に、何度も頼めません。少し待ってから、もう一度お試しください";

/** AIに頼んでよいかを確かめて、よければ1回として数える。 */
export function consumeDraftLimit(userId: string): boolean {
  return consumeRateLimit(`draft:${userId}`, DRAFT_LIMIT, DRAFT_WINDOW_MS);
}
