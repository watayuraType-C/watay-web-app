---
name: db-migration
description: Prisma のスキーマ(prisma/schema.prisma)を変更するときの手順。テーブルや列の追加・変更・削除、マイグレーションの作成と確認に使う。
---

# DBスキーマ変更の手順

1. **破壊的な変更かを、先に判断する。** 次のどれかなら、`schema.prisma` を変える前に、ユーザーに相談する。
   - テーブルや列の削除、列の型の変更
   - 既定値のない `NOT NULL` 列の追加
   - データがすでにある列への `unique` の追加

   本番では、マイグレーションとデプロイが並行して動くため、破壊的な変更は、段階を分ける(追加 → データ移行 → 削除)。
2. `prisma/schema.prisma` を編集し、`npx prisma migrate dev --name <内容を表す名前>` を実行する。名前は、英語の snake_case(例: `add_last_login_to_users`)。
3. 生成された `prisma/migrations/<日時>_<名前>/migration.sql` を読む。**意図しない `DROP` がないか**確認し、要点をユーザーに説明する。
4. `npx prisma generate` を実行する。Prisma 7 は、`migrate dev` では、Prisma Client を生成しない。**手元の型を、新しいスキーマに合わせるために必要**(CIとDockerのビルドは、それぞれ自分で生成する)。
5. PR本文に、**変更したテーブルと列**と、**破壊的かどうか**を書く。

## してはいけないこと

- **適用済みのマイグレーションを、編集・削除しない。** 直したいときは、新しいマイグレーションを作る。
- `prisma db push` を使わない(マイグレーションの履歴が、残らないため)。