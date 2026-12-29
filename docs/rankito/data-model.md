# データモデル

`docs/architecture.md` の「6. データベース」に従う。**新しいテーブルを足すだけ**で、既存のテーブルは変えない
(マイグレーションとデプロイが並行して動くため、安全な形にする)。

| テーブル | 列 | 一意 |
|---|---|---|
| `rankito_tables` | `id`(UUID)、`name`、`admin_user_id`、`phase`、`created_at`、`updated_at` | `name` |
| `rankito_members` | `table_id`、`user_id`、`joined_at`、`last_seen_at` | `(table_id, user_id)` |
| `rankito_rounds` | `id`、`table_id`、`seq`、`topic`(お題)、`low_label`(1の意味)、`high_label`(100の意味)、`theme`(カラーモード)、`ordered_user_ids`(並び。小さい側が先頭)、`revealed_count`、`status`、`created_at` | `(table_id, seq)` |
| `rankito_cards` | `round_id`、`user_id`、`number`、`hint`(null可)、`point`(null可)、`updated_at` | `(round_id, user_id)`、`(round_id, number)` |

- `phase`: `WAITING` / `TALKING` / `REVEALING` / `FINISHED`。`status`: `OPEN` / `CLOSED`(確定済み) / `CANCELED`。
- 合計点は、`CLOSED` の回の `point` を合計する。
- 名前の正規化と、削除時の動作は、trifecta と同じ([../trifecta/data-model.md](../trifecta/data-model.md))。

## 入力の制限

| 項目 | 制限 |
|---|---|
| テーブル名 | 1〜30文字 |
| お題 | 1〜100文字 |
| 両端の意味 | 各1〜30文字 |
| たとえ | 1〜50文字 |
| 参加者 | 2〜10人。テーブルのメンバーだけ |
| 数字 | 1〜100の整数。回の中で重複なし(DBの CHECK 制約と一意制約でも守る) |
