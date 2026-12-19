/**
 * 全ページ共通の「背景」と「キャラクター」の部品。入口と会話画面の両方で使う。
 */
import Image from "next/image";
import { BACKGROUND_IMAGE, CHARACTER_IMAGES, type Mood } from "./images";

/**
 * 画面いっぱいの、ぼかした背景を表示する。
 * 親要素には `relative` が必要。文字が読めるように、上から暗い膜を重ねる。
 */
export function Backdrop() {
  return (
    <>
      {/* 画像は、あらかじめ軽くしてあるので、サーバーでの再変換(unoptimized で無効化)はしない */}
      <Image
        src={BACKGROUND_IMAGE}
        alt=""
        fill
        unoptimized
        priority
        className="object-cover"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-slate-950/30 via-slate-950/20 to-slate-950/70"
      />
    </>
  );
}

/**
 * キャラクターを表示する。表情ごとの画像をすべて重ねておき、いまの状況の1枚だけを見せる。
 * 切り替えのたびに画像を読み込み直すと、一瞬、空白になるため。
 * 大きさは、親要素(`relative` で高さを持つもの)に合わせて、下を揃えて収める。
 */
export function Character({ mood }: { mood: Mood }) {
  return (
    <>
      {(Object.keys(CHARACTER_IMAGES) as Mood[]).map((key) => (
        <Image
          key={key}
          src={CHARACTER_IMAGES[key]}
          alt=""
          fill
          unoptimized
          loading="eager"
          sizes="(min-width: 1024px) 60vw, 100vw"
          aria-hidden
          className={`object-contain object-bottom lg:object-bottom drop-shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-opacity duration-300 ${
            key === mood ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
    </>
  );
}
