/**
 * 全ページに共通する外枠(ルートレイアウト)。
 * `<html>` と `<body>`、フォント、全体のスタイル、ページの基本情報を設定する。
 */
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// next/font はフォントをアプリと一緒に配信するので、表示のときに Google へ取りに行かずに済む
/** 本文向けのフォント。CSS変数にして、`globals.css` から参照できるようにする。 */
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

/** 等幅(すべての文字が同じ幅)のフォント。コードの表示などに向く。 */
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * ブラウザのタブ名や検索結果などに使う、ページの基本情報。
 * タブのアイコンは、ここでは指定しない。`src/app/icon.png` を置くだけで、Next.js が自動で設定する。
 */
export const metadata: Metadata = {
  title: "watay-web-app",
  description: "個人用のWebアプリのプラットフォーム",
};

/**
 * 各ページの内容(`children`)を、共通の外枠に入れて表示する。
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // lang は、ブラウザや読み上げソフトに、ページの言語を伝える指定
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
