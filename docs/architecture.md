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

## 機能ごとの権限

### 目的

機能(ページ)ごとに、ユーザーへ役割を割り当て、使える範囲を制御する。
機能を追加しても、権限の仕組みは作り直さない。

### 役割の考え方

- 役割は「使える / 使えない」ではなく、機能ごとの段階(例: `viewer` < `editor`)で表す。
- 段階の種類は、機能ごとに異なる。
- どの機能にも、暗黙の役割 `none`(使えない)がある。個別に使用を禁止するために必要。
- `users.role = ADMIN` は、全機能で最上位として扱う。機能ごとの個別設定は不要。

### どこに何を持つか

| 項目 | 置き場所 | 理由 |
|---|---|---|
| 機能の一覧(キー・名前・パス) | コード(`src/features/registry.ts`) | 機能の実体はコードであり、デプロイで増える。DBだけに登録すると、ページのない機能ができる。 |
| 機能で使える役割の種類 | コード(レジストリ) | 役割が何をできるかは、ページの実装で決まる。 |
| 機能ごとの既定の役割 | DB(`feature_settings`) | Adminが画面から、デプロイなしで変更できる。 |
| ユーザーごとの役割 | DB(`user_feature_roles`) | 同上。 |

### 役割の決まり方(優先順)

1. Admin → 全機能で最上位
2. `user_feature_roles` に行がある → その役割(`none` も有効)
3. `feature_settings` に行がある → その既定の役割
4. どれもない → `none`

4 は、新機能の追加直後に、意図せず全員へ公開されないための、安全側の既定。

### 判定の実装方針

- 判定は、1つの関数(`src/features/access.ts`)に集約する。
- ページ・Server Action・APIの、すべてで、サーバー側で呼ぶ。`proxy.ts` では行わない(cookieの有無だけを見る方針のため)。
- 権限のない場合は、「権限がありません」の画面を出す。
- 入力値は、Zod で、レジストリの役割の種類と照合する。
- 判定の関数は、Vitest で、単体テストする(Admin、個別設定、`none`、既定、設定なしの組み合わせ)。

### 管理画面

- `/admin`(Adminのみ)に、1画面の表で、機能 × ユーザーの役割を、一覧・変更できるようにする。
- 先頭行は、機能ごとの既定の役割。
- Admin のユーザーは、読み取り専用(「全権」と表示)。
- 他のユーザーを Admin に昇格させる UI は、作らない(必要になったら、DBで直接設定する)。

### 新機能を追加する手順

1. レジストリに、項目を足し、ページを作る。
2. デプロイする(この時点で使えるのは、Adminだけ)。
3. `/admin` で、既定の役割を変更し、公開する。

## 5. データベース

- テーブル名・列名は、`snake_case`(Prisma の `@@map` / `@map` で対応)。
- Prisma Client の生成先は `src/generated/prisma`(**Git管理外**)。`npx prisma generate` で作る。Prisma 7 は、`migrate dev` でも、自動では生成しない。
- 接続先は `prisma.config.ts` と、環境変数 `DATABASE_URL` で決まる。
- **本番の接続は、Supabase の Session pooler(5432)に一本化**している。アプリもマイグレーションも、同じURLを使う。Direct は IPv6 のみで届かないことがあり、Transaction pooler は、常時起動のコンテナには不要なため。
- **マイグレーションは、GitHub Actions(`migrate.yml`)で本番に適用する。** Render の無料プランでは、Pre-Deploy Command が使えないため。
- 注意: マイグレーションとアプリのデプロイは、**並行して動く**。「列やテーブルを足すだけ」の変更は安全。破壊的な変更(列の削除など)の前には、運用を見直すこと。

### 権限まわりのテーブル

- `feature_settings(feature_key PK, default_role, updated_by, updated_at)`: 機能ごとの既定の役割
- `user_feature_roles(user_id, feature_key, role, granted_by, updated_at)`: ユーザーごとの役割。`(user_id, feature_key)` を一意にする。
- `feature_key` と `role` は、文字列で持ち、値の妥当性は、アプリ側(レジストリ + Zod)で検証する。
  - 理由: 機能や役割を増やすたびに、マイグレーションが必要になるのを避けるため。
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
