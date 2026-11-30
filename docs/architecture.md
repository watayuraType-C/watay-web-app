# アーキテクチャと設計判断

このドキュメントは、watay-web-app の構成と、「なぜそうしたか」を残すためのもの。

## 1. 目的と方針

- 個人用のWebアプリを、機能を**ページ単位で少しずつ追加**していくプラットフォーム。
- CI/CD とインフラ運用の練習を兼ねた、**学習用**のプロジェクト。
- **ロックインを避ける**: DBは素のPostgreSQLとして使い、`DATABASE_URL` の差し替えだけで移行できるようにする。Supabase固有の機能(Supabase Auth など)は使わない。

## 2. 全体構成

```
ブラウザ ──→ Render(Next.js、Dockerコンテナ)──→ Supabase の PostgreSQL(Session pooler 経由)
                                                      ↑
GitHub Actions(prisma migrate deploy)──────────────┘

ローカル: Next.js(npm run dev)+ Docker の PostgreSQL(docker-compose.yml)
```

## 3. 技術選定と理由

| 分類 | 選んだもの | 理由 |
|---|---|---|
| フレームワーク | Next.js 16(App Router、TypeScript、`src/` 配置) | ページ単位で機能を足しやすい |
| スタイル | Tailwind CSS 4 | |
| ORM | Prisma **7**(driver adapter: `@prisma/adapter-pg`) | Prisma 8 は RC で API が大きく変わるため、Auth.js のアダプターとの互換性を優先して 7 を使う |
| 認証 | Auth.js v5(`next-auth@beta`)+ Prisma アダプター | 認証データを自前のテーブルで持ち、Supabase に依存しない |
| DB | PostgreSQL 17(ローカルは Docker、本番は Supabase) | ローカルと本番で、メジャーバージョンを合わせる |
| 本番実行 | Render の Web Service(Docker) | `main` へのマージで自動デプロイ |

## 4. 認証と権限

- **Googleログイン**のみ。**DBセッション**(JWTではない)。テーブルは `users` / `accounts` / `sessions` / `verification_tokens`(Prisma 管理)。
- Googleアカウントを持つ人は、誰でもログインできる(Googleの `email_verified` が true のときだけ許可)。
- `session` コールバックで、`session.user` に `id` と `role` を載せる。
- **`proxy.ts`**(Next.js 16 で `middleware.ts` から改名。Node.js ランタイム)は、セッション Cookie の**有無だけ**を見て、無ければ `/login` へ送る。公開パスは `/login`、`/privacy`、`/api/auth`、`/api/health`。
- **本当の認証確認は、各ページ・APIの `auth()` で行う**。
- 権限(`role`): `USER` / `ADMIN`。基本機能は全員が使える。**機能ごとのアクセス可否は、Admin が決める**(今後、Admin画面で実装する)。
- `AUTH_URL`(アプリの公開URL)と、本番の `AUTH_TRUST_HOST=true` が必要。プロキシの内側で、リダイレクト先を間違えないようにするため。
- Google の OAuth 同意画面は、本番(公開)。スコープは基本のもの(`openid`、`email`、`profile`)だけ。

## 5. データベース

- テーブル名・列名は、`snake_case`(Prisma の `@@map` / `@map` で対応)。
- Prisma Client の生成先は `src/generated/prisma`(**Git管理外**)。`npx prisma generate` で作る。Prisma 7 は、`migrate dev` でも、自動では生成しない。
- 接続先は `prisma.config.ts` と、環境変数 `DATABASE_URL` で決まる。
- **本番の接続は、Supabase の Session pooler(5432)に一本化**している。アプリもマイグレーションも、同じURLを使う。Direct は IPv6 のみで届かないことがあり、Transaction pooler は、常時起動のコンテナには不要なため。
- **マイグレーションは、GitHub Actions(`migrate.yml`)で本番に適用する。** Render の無料プランでは、Pre-Deploy Command が使えないため。
- 注意: マイグレーションとアプリのデプロイは、**並行して動く**。「列やテーブルを足すだけ」の変更は安全。破壊的な変更(列の削除など)の前には、運用を見直すこと。

## 6. デプロイと CI

- **Render**(無料プラン): `main` へのマージで、`Dockerfile` からビルドして自動デプロイ。ヘルスチェックは `/api/health`。無料プランは、しばらく使わないとスリープし、次の最初のアクセスが遅い。
- **Dockerfile**: マルチステージ(base / deps / builder / runner)。`node:26-slim`(Alpineではなく Debian。Prisma との相性のため)。`output: "standalone"` で、実行に必要なファイルだけを残す。非rootユーザーで実行。`HOSTNAME=0.0.0.0` は、コンテナの外から接続できるようにするために必要。ビルド時の `DATABASE_URL` は、形だけのダミー。`.env` は、イメージに入れない。
- **CI**(`ci.yml`): `check`(lint → `prisma generate` → `next typegen` → `tsc` → build)と、`docker`(イメージのビルドのみ)。CIでは、本番のSecretを使わない。
- **ブランチ保護(Ruleset)は、作っていない**(学習用でスピードを優先するため)。代わりに、運用ルールとして、**`main` に直接pushしない**。必ずPRを作る。

## 7. 開発環境(Windows + WSL2)

- WSL2は、ミラーモード、systemd 有効。Docker CE は、WSL の中。Node.js は fnm で管理(`.node-version`)。
- WSL の仮想ネットワークカード(`eth0`)の**オフロード(TSO/GSO/GRO)を切っている**(udevルール)。切らないと、TLSの接続が、毎回約1.5秒遅れる。
- `NODE_OPTIONS=--dns-result-order=ipv4first` を設定している。
- Claude Code の MCP は、接続が遅い場合に備えて、`MCP_TIMEOUT=120000` を設定している。
