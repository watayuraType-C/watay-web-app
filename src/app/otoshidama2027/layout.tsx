/**
 * お年玉企画2027 の全画面の共通の枠。ヘッダーと、赤い背景を表示する。
 * ログインと役割の確認は、ここではなく各ページで行う(画面の移動では、枠は描き直されないため)。
 */
import type { ReactNode } from "react";
import { SiteHeader } from "./_components/site-header";

/** ヘッダーの下に、各画面を表示する。 */
export default function OtoshidamaLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-red-800 to-red-950">
      <SiteHeader />
      {children}
    </div>
  );
}
