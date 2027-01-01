/**
 * お年玉企画2027 の全画面の共通の枠。ヘッダー、飾りの文字のフォント、紙吹雪の描画を用意する。
 * ログインと役割の確認は、ここではなく各ページで行う(画面の移動では、枠は描き直されないため)。
 */
import { Dela_Gothic_One, Yuji_Boku } from "next/font/google";
import type { ReactNode } from "react";
import { EffectsCanvas } from "./_components/effects";
import { SiteHeader } from "./_components/site-header";
import "./otoshidama.css";

// 日本語のフォントは大きいので、先読みはせず、画面に出る文字の分だけを読み込ませる
/** 題名やボタンに使う、力強い文字。 */
const display = Dela_Gothic_One({
  weight: "400",
  preload: false,
  variable: "--font-oto-display",
});

/** 物語の語りに使う、筆の文字。 */
const brush = Yuji_Boku({
  weight: "400",
  preload: false,
  variable: "--font-oto-brush",
});

/** ヘッダーの下に、各画面を表示する。 */
export default function OtoshidamaLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      lang="ja"
      // isolate で重なりの基準を作り、各画面の背景を、この枠の色と文字の間に置けるようにする
      className={`oto isolate flex min-h-dvh flex-col overflow-x-clip bg-[#0b1030] ${display.variable} ${brush.variable}`}
    >
      <SiteHeader />
      {children}
      <EffectsCanvas />
    </div>
  );
}
