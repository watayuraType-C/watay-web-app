/**
 * データベースを操作する Prisma Client を、アプリ全体で1つだけ用意して共有する。
 * DBを使う処理は、このファイルの `prisma` を読み込んで使う。
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * 作成済みの Prisma Client を、グローバル領域(`globalThis`)に置いておくための入れ物。
 * 開発中のホットリロード(コードの変更を、再起動せずに反映する仕組み)で
 * このファイルが読み込み直されても、グローバル領域の値は残るので、使い回せる。
 */
// globalThis の型には prisma が無いので、一度 unknown にしてから、型を付け直す
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * 環境変数 `DATABASE_URL` の接続先を使って、新しい Prisma Client を作る。
 * 接続先をコードに書かないことで、URLの差し替えだけで、別のDBに移行できる。
 */
function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  // 設定漏れに気づきやすいように、原因がわかるメッセージで、ここで止める
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }
  // driver adapter(Prisma と、DBに接続するライブラリをつなぐ部品)。PostgreSQL 用を使う
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

/** アプリ全体で共有する、データベース操作の窓口。 */
// 作成済みのものがあれば使い回し、無いときだけ新しく作る
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

// 開発中に、読み込み直しのたびに Client が増えて、DBの接続数を使い切らないようにする。
// 本番はホットリロードが無いので、グローバル領域に置く必要がない
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}