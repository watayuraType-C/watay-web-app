/**
 * 画面を移るたびに作り直される枠(template)。ふすまが開く動きで、場面の切り替わりを見せる。
 * 定期的な取り直しでは作り直されないので、遊んでいる途中に閉じることはない。
 */
import type { ReactNode } from "react";

/** ふすまの後ろに、各画面を表示する。 */
export default function OtoshidamaTemplate({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <div aria-hidden="true" className="oto-fusuma oto-fusuma-left" />
      <div aria-hidden="true" className="oto-fusuma oto-fusuma-right" />
      {children}
    </>
  );
}
