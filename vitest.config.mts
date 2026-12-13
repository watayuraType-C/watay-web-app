/**
 * Vitest(単体テストのライブラリ)の設定。
 */
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // DBを使うテストのために、.env の DATABASE_URL を読み込む(CIでは、設定済みの値が優先される)
    setupFiles: ["dotenv/config"],
  },
  resolve: {
    // テストでも、アプリと同じ `@/`(src フォルダ)の書き方で読み込めるようにする
    alias: { "@/": new URL("./src/", import.meta.url).pathname },
  },
});
