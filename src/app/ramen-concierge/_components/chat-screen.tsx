/**
 * 会話形式の画面の共通レイアウト。ぼかした背景の上に、キャラクターと会話欄を表示する。
 * スマホは縦並び(上にキャラクター、下に会話欄)、PCは横並び(左にキャラクター、右に会話欄)。
 */
import Image from "next/image";
import { CHARACTER_NAME, ICON_IMAGE, LOGO_IMAGE, type Mood } from "./images";
import { Backdrop, Character } from "./scene";
import { SiteHeader } from "./site-header";

/** 会話画面に必要な値。 */
type ChatScreenProps = {
  /** 画面の見出し(読み上げと、会話欄の上部に使う)。 */
  title: string;
  /** キャラクターの表情。 */
  mood: Mood;
  /** 吹き出しの一覧。 */
  children: React.ReactNode;
  /** 会話欄の下に置く入力欄。 */
  footer: React.ReactNode;
};

/**
 * 背景の上に、キャラクターと会話欄を重ねて表示する。
 * `h-dvh` は、スマホのアドレスバーが出入りしても、画面にぴったり収まる高さ。
 */
export function ChatScreen({ title, mood, children, footer }: ChatScreenProps) {
  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-slate-950 text-white lg:flex-row">
      <Backdrop />

      <SiteHeader />

      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* キャラクター。スマホでは、会話欄の下に少しもぐり込ませて、奥行きを出す。
            PCでは、左上に大きな題字を置き、キャラクターは会話欄の近く(右寄せ)に立たせる */}
        <div className="relative h-[34dvh] min-h-40 shrink-0 lg:h-auto lg:min-h-0 lg:flex-1">
          <Image
            src={LOGO_IMAGE}
            alt=""
            width={240}
            height={121}
            unoptimized
            className="absolute left-8 top-6 z-10 hidden w-64 drop-shadow-xl lg:block xl:w-72"
          />
          {/* PCでは、頭を少しヘッダーに重ねて、大きく見せる(クリックの邪魔にならないように pointer-events-none)。
              スマホでは、足元(切れた面)を会話欄の下に隠す */}
          <div className="pointer-events-none absolute inset-0 lg:-right-12 lg:-top-12 lg:z-40">
            <Character mood={mood} />
          </div>
        </div>

        <section
          aria-labelledby="chat-title"
          className="relative z-10 lg:z-50 -mt-10 flex min-h-0 flex-1 flex-col gap-3 rounded-t-3xl border border-white/10 bg-slate-950/70 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-xl lg:m-6 lg:mt-6 lg:w-[min(46vw,780px)] lg:flex-none lg:rounded-3xl lg:p-5"
        >
          <h1
            id="chat-title"
            className="flex items-center gap-2 text-base font-bold lg:text-lg"
          >
            <span aria-hidden className="h-4 w-1 rounded-full bg-orange-500" />
            {title}
          </h1>
          <ul className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain">
            {children}
          </ul>
          {/* 入力欄の文字は16px以上にする。小さいと、iPhone が入力時に画面を勝手に拡大するため */}
          <div className="[&_button]:min-h-11 [&_input]:min-h-11 [&_input]:text-base">
            {footer}
          </div>
        </section>
      </div>
    </main>
  );
}

/**
 * らーなびちゃんの吹き出しを1つ表示する。
 */
export function CharacterBubble({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <Image
        src={ICON_IMAGE}
        alt={CHARACTER_NAME}
        width={48}
        height={48}
        unoptimized
        className="size-9 shrink-0 rounded-full lg:size-11"
      />
      <p className="min-w-0 rounded-2xl rounded-tl-none bg-white px-4 py-3 text-slate-900 shadow-md">
        {children}
      </p>
    </li>
  );
}

/**
 * ユーザーの発言の吹き出しを1つ表示する。
 */
export function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex justify-end">
      <p className="max-w-[80%] break-all rounded-2xl rounded-tr-none bg-orange-500 px-4 py-3 text-slate-950 shadow-md">
        {children}
      </p>
    </li>
  );
}

/**
 * 表示している情報が Google Maps のものであることを示す。
 * Google の規約で、この名前は翻訳も改行もしてはいけない。
 */
export function GoogleMapsAttribution({ onLight = false }) {
  return (
    <span
      translate="no"
      className={`block whitespace-nowrap font-sans text-sm ${onLight ? "text-[#5e5e5e]" : "text-white"}`}
    >
      Google Maps
    </span>
  );
}
