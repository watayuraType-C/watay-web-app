-- trifecta の回答を、「上位3つ」から、「7つ全部の並べ替え(1位〜7位)」に変える。
-- 採点に使うのは、これまでどおり先頭の3つだけ(アプリ側で取り出す)。

-- 古い制約(3つだけを許す)を外す
ALTER TABLE "trifecta_picks" DROP CONSTRAINT "trifecta_picks_picks_check";

-- すでにある3つの回答(開発中のデータ)は、残りの番号を小さい順に後ろへ足して、7つにそろえる。
-- 先頭の3つは変わらないので、採点済みの点数とも食い違わない
UPDATE "trifecta_picks"
SET "picks" = "picks" || ARRAY(
  SELECT g FROM generate_series(0, 6) AS g
  WHERE g <> ALL("trifecta_picks"."picks")
  ORDER BY g
)
WHERE cardinality("picks") = 3;

-- 新しい制約。番号は7つで、0〜6がすべて含まれる(=重複なしの並べ替え)
ALTER TABLE "trifecta_picks" ADD CONSTRAINT "trifecta_picks_picks_check"
  CHECK (
    cardinality("picks") = 7
    AND "picks" @> ARRAY[0, 1, 2, 3, 4, 5, 6]
  );
