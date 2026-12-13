# watay-web-app

個人用Webアプリのプラットフォーム(Next.js / Prisma / Auth.js、本番は Render + Supabase)。
学習用のプロジェクト。設計の背景と判断は、次のドキュメントを読むこと。

@docs/architecture.md

## 基本ルール

- 説明、コメント、コミットメッセージ、PRは、**日本語**で書く。
- 学習用なので、**初学者にもわかるように、「何のためか」「なぜそうするか」を説明**する。
- **`main` に直接pushしない。** 作業は、ブランチ(`feat/` `fix/` `chore/` `docs/` + 名前)を切って、PRを作る。
- **本番DBに、手元から直接つながない。** 本番のマイグレーションは、GitHub Actions(`migrate.yml`)で行う。
- Dockerのコマンドは、**管理コマンド形式**で書く(`docker image build --tag ...`、`docker container run ...`、`docker image ls` など)。
- PRの本文は、`.github/pull_request_template.md` の構成に沿って書く。

## 確認と、DBまわりのコマンド

`package.json` の `scripts` 以外で、覚えておくこと。

- **型チェック**は、順番が大事: `npx prisma generate` → `npx next typegen` → `npx tsc --noEmit`
- **スキーマを変えたら**: `npx prisma migrate dev --name <名前>` でマイグレーションを作る(本番への適用は、GitHub Actions)。
- **PRを作る前に**、CIと同じ確認(lint → `prisma generate` → 型チェック → `npm test` → build)を、手元で通す。`npm test` には、ローカルのDB(Docker)の起動が必要。

## 設計上の守ること

- **認証**: ページとAPIでは、必ず `auth()` で、ログイン状態を確認する(`proxy.ts` のCookie判定だけに頼らない)。
- **公開ページを増やすとき**は、`src/proxy.ts` の `PUBLIC_PATHS` にも追加する。
- **DB**: Prisma は `src/lib/prisma.ts` 経由で使う。Supabase固有の機能は使わない。スキーマを変えたら、マイグレーションを作る。**破壊的な変更(列の削除など)の前に、相談する。**
- `src/generated/` は、Prismaが生成するコードで、Git管理外。手で編集しない。
- Next.js 16 では、`middleware.ts` ではなく、**`proxy.ts`** を使う。
- **環境変数を増やしたら**、`.env.example` に、説明つきで追記する。

## コード規約

日本語のコメントと、TSDocを書く。詳細は `.claude/rules/coding-style.md` を参照。
- 機能ごとの仕様書は `docs/<機能名>/` に置く。その機能を実装する前に、必ず読むこと。
