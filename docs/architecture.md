# アーキテクチャと設計判断

このドキュメントは、watay-web-app の構成と、「なぜそうしたか」を残すためのもの。

## 1. 目的と方針

- 個人用のWebアプリを、機能を**ページ単位で少しずつ追加**していくプラットフォーム。
- CI/CD とインフラ運用の練習を兼ねた、**学習用**のプロジェクト。
- **ロックインを避ける**: DBは素のPostgreSQLとして使い、`DATABASE_URL` の差し替えだけで移行できるようにする。Supabase固有の機能(Supabase Auth など)は使わない。
- 機能ごとの仕様書は `docs/<機能名>/` に置く。その機能を実装する前に、必ず読むこと。
- 機能の仕様書: [trifecta(オーナーの価値観を当てるゲーム)](trifecta/overview.md)、[RANKITO(たとえて並べるゲーム)](rankito/overview.md)、[お年玉企画2027](otoshidama2027/overview.md)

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
| 入力値の検査 | Zod | 画面から送られた役割が、定義されたものかを確かめる |
| 単体テスト | Vitest | 権限の判定を、画面を操作せずに確かめる |

## 4. 認証(ログイン)

認証は「誰なのか」の確認。「何をしてよいか」は、[5. 権限](#5-権限)で扱う。

### ログインの方式

- **Googleログイン**のみ。
- Googleアカウントを持つ人は、誰でもログインできる(Googleの `email_verified` が true のときだけ許可)。
- Google の OAuth 同意画面は、本番(公開)。スコープ(取得する情報の範囲)は、基本のもの(`openid`、`email`、`profile`)だけ。

### セッション

- セッション(ログインしている状態の記録)は、**DBに保存する**。JWT(情報を詰めた署名付きの文字列)は使わない。
- テーブルは `users` / `accounts` / `sessions` / `verification_tokens`(Prisma 管理)。
- `session` コールバックで、`session.user` に `id` と `role` を載せる。

### ログインの確認は2段階

| 場所 | 確認すること | 役割 |
|---|---|---|
| `proxy.ts`(リクエストがページに届く前の処理) | セッション Cookie の**有無だけ** | 無ければ `/login` へ送る、簡易的な振り分け |
| 各ページ・API の `auth()` | セッションが有効か | **本当の認証確認** |

- `proxy.ts` は、Next.js 16 で `middleware.ts` から改名されたもの(Node.js ランタイム)。
- ログインなしで開けるパスは、`/login`、`/privacy`、`/api/auth`、`/api/health`。

### 必要な環境変数

- `AUTH_URL`(アプリの公開URL)と、本番の `AUTH_TRUST_HOST=true`。
- 本番はプロキシ(中継サーバー)の内側で動くため、リダイレクト先を間違えないようにする。

## 5. 権限

### 全体の権限

`users.role` は、`USER` / `ADMIN` の2種類。`ADMIN` は、全機能を最上位の役割で使える。

### 機能の種類

機能(ページ)を作るときは、次のどちらかを選ぶ。

| 種類 | 使える人 | 役割の割り当て |
|---|---|---|
| **基本機能** | Googleアカウントでログインした人、全員 | しない |
| **特殊機能** | 役割がある人と、Admin | Admin が、機能ごとに割り当てる |

- 基本機能も、ログインは必要(ログインなしで開ける公開ページとは別)。
- 以下の「役割」の説明は、特殊機能だけが対象。

### 役割の考え方

- 役割は、機能ごとの**段階**で表す(例: `viewer` < `editor`)。段階の種類は、機能ごとに異なる。
- 「使えない」を表す役割 `none` は、**必要な機能だけ**が定義する。既定の役割がある機能で、特定の人だけを禁止したい場合に使う。
- 機能を追加しても、権限の仕組みは作り直さない。

### 役割の決まり方

上から順に調べて、最初に当てはまったものを使う。

| 順 | 条件 | 結果 |
|---|---|---|
| 1 | Admin である | その機能の最上位の役割 |
| 2 | `user_feature_roles` に行がある | その役割 |
| 3 | `feature_settings` に行がある | その既定の役割 |
| 4 | どれもない | 使えない |

- 2と3で、レジストリに定義のない役割は、行がないものとして扱う(役割を定義から削除した場合など)。個別の役割が定義にないユーザーは、既定に従う。
- そのため、`none` を定義から削除すると、禁止していた人にも既定の役割が適用される。
- 既定の役割を設定しなければ、割り当てた人(と Admin)だけが使える。新機能が、意図せず全員へ公開されることはない。

### 何をどこに持つか

レジストリは、機能の一覧をコードにまとめたもの(`src/features/registry.ts`)。テーブルの定義は、[6. データベース](#6-データベース)を参照。

| 項目 | 置き場所 | 理由 |
|---|---|---|
| 機能の一覧(キー・名前・パス・種類) | コード(レジストリ) | 機能の実体はコードであり、デプロイで増える。DBだけに登録すると、ページのない機能ができる |
| 特殊機能で使える役割の種類 | コード(レジストリ) | 役割で何ができるかは、ページの実装で決まる |
| 機能ごとの既定の役割 | DB(`feature_settings`) | Admin が画面から、デプロイなしで変更できる |
| ユーザーごとの役割 | DB(`user_feature_roles`) | 同上 |

### 判定の実装方針

- 判定は、`src/features/access.ts` の関数に集約する。優先順のルールは、DBに触れない `resolve-role.ts` に分けて、DBなしでテストする。
- 特殊機能では、ページ・Server Action(画面の操作から呼ぶ、サーバー側の関数)・APIの、**すべてで、サーバー側で呼ぶ**。
- `proxy.ts` では判定しない(Cookie の有無だけを見る方針のため)。
- 権限がない場合は、「権限がありません」の画面を出す(例: `/ramen-concierge/none`)。
- `/admin` は例外で、Admin 以外には 404 を返し、画面があること自体を見せない。
- 画面から送られた役割は、Zod で、レジストリの役割の種類と照合する。
- 判定の関数は、Vitest で単体テストする(Admin、個別設定、`none`、既定、設定なし、定義にない役割、の組み合わせ)。

### 管理画面

- `/admin`(Adminのみ)の1画面の表で、特殊機能の役割を一覧・変更する。
- 表は、列が機能、行がユーザー。**先頭行は、機能ごとの既定の役割**。`none` を持たない機能では「未設定」も選べる。
- 役割は、選んだ瞬間に保存する。
- 列は、レジストリから作る。機能を追加しても、DBの列は増えない。
- ユーザーの欄で「既定に従う」を選ぶと、個別の行を削除する。
- Admin のユーザーの行は、読み取り専用(「全権」と表示)。

### Admin の設定

ユーザーを Admin にする UI は作らない。対象の人が一度ログインした後に、Supabase の SQL Editor で設定する(最初の1人も同じ)。

```sql
UPDATE users SET role = 'ADMIN' WHERE email = '対象のメールアドレス';
```

### 新機能を追加する手順

1. **基本機能か、特殊機能かを決める**。
2. レジストリに項目を足し(特殊機能は、役割の種類も)、ページを作る。
3. デプロイする。基本機能は、この時点で全員が使える。特殊機能は、Admin だけが使える。
4. 特殊機能は、`/admin` で、ユーザーの役割か、既定の役割を設定する。

## 6. データベース

### 基本ルール

- テーブル名・列名は、`snake_case`(Prisma の `@@map` / `@map` で対応)。
- 接続先は、`prisma.config.ts` と、環境変数 `DATABASE_URL` で決まる。
- Prisma Client(DBを操作するコード)の生成先は、`src/generated/prisma`(**Git管理外**)。`npx prisma generate` で作る。Prisma 7 は、`migrate dev` でも、自動では生成しない。

### 本番の接続

- Supabase の **Session pooler(5432)に一本化**している。アプリもマイグレーションも、同じURLを使う。プーラーは、DBへの接続を中継して使い回す仕組み。
- ほかの接続方法を使わない理由:
  - Direct(中継なし)は、IPv6 のみで、届かないことがある。
  - Transaction pooler は、常時起動のコンテナには不要。

### 本番のマイグレーション

- マイグレーション(テーブル構成の変更を適用すること)は、**GitHub Actions(`migrate.yml`)で行う**。Render の無料プランでは、Pre-Deploy Command(デプロイ直前のコマンド実行)が使えないため。
- 注意: マイグレーションとアプリのデプロイは、**並行して動く**。「列やテーブルを足すだけ」の変更は安全。破壊的な変更(列の削除など)の前には、運用を見直すこと。

### 権限まわりのテーブル

| テーブル | 内容 | 列 | 一意にする列 |
|---|---|---|---|
| `feature_settings` | 機能ごとの既定の役割 | `feature_key`、`default_role`、`updated_by`、`updated_at` | `feature_key`(主キー) |
| `user_feature_roles` | ユーザーごとの役割 | `user_id`、`feature_key`、`role`、`granted_by`、`updated_at` | `(user_id, feature_key)`(主キー) |

- ユーザーを削除すると、そのユーザーの `user_feature_roles` の行も削除する。
- `updated_by` と `granted_by` には、操作した Admin のユーザーIDを記録する。記録用なので外部キーにせず、その Admin を削除しても、設定は残す。
- `feature_key` と役割の列は、文字列で持ち、値の妥当性は、アプリ側(レジストリ + Zod)で検証する。
- 理由: 機能や役割を増やすたびに、マイグレーションが必要になるのを避けるため。

## 7. デプロイと CI

- **Render**(無料プラン): `main` へのマージで、`Dockerfile` からビルドして自動デプロイ。ヘルスチェックは `/api/health`。無料プランは、しばらく使わないとスリープし、次の最初のアクセスが遅い。
- **Dockerfile**: マルチステージ(base / deps / builder / runner)。`node:26-slim`(Alpineではなく Debian。Prisma との相性のため)。`output: "standalone"` で、実行に必要なファイルだけを残す。非rootユーザーで実行。`HOSTNAME=0.0.0.0` は、コンテナの外から接続できるようにするために必要。ビルド時の `DATABASE_URL` は、形だけのダミー。`.env` は、イメージに入れない。
- **CI**(`ci.yml`): `check`(lint → `prisma generate` → `next typegen` → `tsc` → `migrate deploy` → test → build。テスト用の使い捨ての PostgreSQL を起動する)と、`docker`(イメージのビルドのみ)。CIでは、本番のSecretを使わない。
- **ブランチ保護(Ruleset)は、作っていない**(学習用でスピードを優先するため)。代わりに、運用ルールとして、**`main` に直接pushしない**。必ずPRを作る。

## 8. 開発環境(Windows + WSL2)

- WSL2は、ミラーモード、systemd 有効。Docker CE は、WSL の中。Node.js は fnm で管理(`.node-version`)。
- WSL の仮想ネットワークカード(`eth0`)の**オフロード(TSO/GSO/GRO)を切っている**(udevルール)。切らないと、TLSの接続が、毎回約1.5秒遅れる。
- `NODE_OPTIONS=--dns-result-order=ipv4first` を設定している。
- Claude Code の MCP は、接続が遅い場合に備えて、`MCP_TIMEOUT=120000` を設定している。
