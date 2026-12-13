/**
 * Vitest(単体テストのライブラリ)の設定。
 */
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // テストでも、アプリと同じ `@/`(src フォルダ)の書き方で読み込めるようにする
    alias: { "@/": new URL("./src/", import.meta.url).pathname },
  },
});
