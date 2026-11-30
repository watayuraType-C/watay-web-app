# watay-web-app

個人用のWebアプリのプラットフォーム。機能をページ単位で、少しずつ追加していく。
CI/CDとインフラ運用の練習も兼ねている。

## 技術スタック

| 分類 | 使うもの |
|---|---|
| フレームワーク | Next.js 16(App Router, TypeScript, Tailwind CSS 4) |
| 認証 | Auth.js v5(Googleログイン、DBセッション) |
| DB | PostgreSQL(本番は Supabase を「素のPostgreSQL」として使用) |
| ORM | Prisma 7(driver adapter: `@prisma/adapter-pg`) |
| 本番 | Render(Docker)、自動デプロイは `main` へのマージ |
| CI/CD | GitHub Actions |

DBの切り替えは `DATABASE_URL` の差し替えだけで済む設計にしている(Supabase固有の機能は使わない)。

## ディレクトリ構成

```
src/
  app/            ページとAPI(App Router)
  auth.ts         Auth.js の設定
  proxy.ts        未ログインの簡易判定(Cookieの有無だけを見る)
  lib/prisma.ts   Prisma Client
  generated/      Prismaが生成するコード(Git管理外)
prisma/           スキーマとマイグレーション
Dockerfile        本番用イメージ(マルチステージ)
docker-compose.yml  ローカル用のPostgreSQL
.github/workflows/  CI と、本番DBのマイグレーション
```

## ローカル開発

前提: Node.js 26(`.node-version`)、Docker(Docker Compose v2)

```bash
npm ci
cp .env.example .env        # 値を入れる
docker compose up -d db     # ローカルのPostgreSQL
npx prisma generate         # Prisma Client を生成
npx prisma migrate dev      # マイグレーションを適用
npm run dev                 # http://localhost:3000
```

主なコマンド:

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバー |
| `npm run lint` | lint |
| `npx tsc --noEmit` | 型チェック(事前に `npx next typegen`) |
| `npm run build` | 本番ビルド |
| `npx prisma migrate dev --name <名前>` | スキーマ変更からマイグレーションを作る |
| `docker compose down` | DBを停止(データは、ボリュームに残る) |

## 認証と権限

- Googleアカウントがあれば、誰でもログインできる(`email_verified` が必須)。
- 未ログインは `/login` に飛ばす。`proxy.ts` はCookieの有無だけを見て、本当の判定は、各ページの `auth()` で行う。
- ユーザーには `role`(`USER` / `ADMIN`)がある。管理者にするには、DBで、該当ユーザーの `role` を `ADMIN` に更新する。
- 今後、Admin画面から、機能ごとにアクセスの可否を設定できるようにする予定。

## デプロイ(本番)

- **アプリ**: `main` にマージすると、Renderが `Dockerfile` からイメージを作って、デプロイする。ヘルスチェックは `/api/health`。
- **DBマイグレーション**: `prisma/` の変更が `main` に入ると、GitHub Actions(`migrate.yml`)が `prisma migrate deploy` を実行する。手動実行もできる。接続先は、リポジトリのSecret `DATABASE_URL`。
- **Renderの環境変数**: `DATABASE_URL`、`AUTH_SECRET`、`AUTH_GOOGLE_ID`、`AUTH_GOOGLE_SECRET`、`AUTH_URL`、`AUTH_TRUST_HOST=true`

本番イメージを、手元で確認する場合:

```bash
docker image build --tag watay-web-app:local .
docker container run --rm --network host --env-file .env --env PORT=3100 watay-web-app:local
curl -i http://localhost:3100/api/health
```

注: マイグレーションとアプリのデプロイは、別々に、並行して動く。列やテーブルを「足すだけ」の変更なら安全。破壊的な変更の前に、運用を見直す。

## CI

PRと `main` へのpushで `ci.yml` が動く。

- `check`: lint → `prisma generate` → 型チェック → ビルド
- `docker`: Dockerイメージのビルド(pushはしない)

## 開発環境メモ(Windows + WSL2)

- WSL2で、TLSの接続が、毎回1秒以上遅くなる場合は、仮想NICのオフロードを切る。
  `sudo ethtool -K eth0 tso off gso off gro off`(永続化するには、`/etc/udev/rules.d/` にルールを置く)
- GitHub MCP を使う場合は、環境変数 `GITHUB_PAT` を設定する。接続が遅いときは、`MCP_TIMEOUT=120000` を設定する。

## 秘密情報の扱い

`.env` は、Gitにも、Dockerイメージにも入れない(`.gitignore` と `.dockerignore` で除外)。
本番の値は、RenderとGitHubのSecretにだけ置く。
