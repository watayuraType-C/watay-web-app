/**
 * 回数の制限。決まった時間のあいだに、同じ人が何回まで実行できるかを数える。
 * LLM のように、呼ぶたびに費用がかかる処理の、使いすぎ(誤操作や悪用)を防ぐために使う。
 * 数えるのは、サーバーのメモリの上だけ(再起動で消える。サーバーが複数あると、台ごとに数える)。個人用の規模では、これで十分。
 */

/** キーごとの、実行した時刻(ミリ秒)の一覧。 */
const history = new Map<string, number[]>();

/**
 * 実行してよいかを確かめて、よければ1回として数える。
 * 直近 `windowMs` のあいだに、すでに `limit` 回実行していたら、false を返す(数えない)。
 * `now` は、テストで時刻を差し替えるための引数。
 */
export function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): boolean {
  const recent = (history.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    history.set(key, recent);
    return false;
  }
  history.set(key, [...recent, now]);
  return true;
}

/** 数えた内容を、すべて消す。テスト用。 */
export function resetRateLimits() {
  history.clear();
}
