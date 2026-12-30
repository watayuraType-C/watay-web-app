/**
 * お年玉企画2027 のトップ画面(`/otoshidama2027`)。タイトルと紹介、スタートボタンを表示する。
 */
import Link from "next/link";
import { requireOtoshidamaRole } from "@/features/otoshidama2027/require-user";
import { PRIMARY_BUTTON, Screen } from "./_components/screen";

/** ブラウザのタブ名に使う、ページの基本情報。 */
export const metadata = { title: "お年玉企画2027 | watay-web-app" };

/** 企画の始まりの画面を表示する。役割の確認は、サーバー側で行う。 */
export default async function OtoshidamaTopPage() {
  await requireOtoshidamaRole();

  return (
    <Screen>
      <p className="text-sm font-bold tracking-[0.4em] text-amber-200">
        HAPPY NEW YEAR 2027
      </p>
      <h1 className="text-5xl font-black leading-tight text-amber-300 sm:text-7xl">
        お年玉企画
        <br />
        2027
      </h1>
      <p className="max-w-md text-lg leading-relaxed">
        お年玉2027、スタートです。
        <br />
        3人で力を合わせて5つの挑戦をクリアし、お年玉を手に入れよう。
      </p>
      <Link href="/otoshidama2027/intro" className={PRIMARY_BUTTON}>
        スタート
      </Link>
    </Screen>
  );
}
