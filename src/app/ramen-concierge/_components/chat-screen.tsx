/**
 * 会話形式の画面の共通レイアウト。背景、左上の題字、右側の会話欄を表示する。
 */
import Image from "next/image";
import Link from "next/link";
import { RAMEN_CONCIERGE } from "@/features/registry";
import {
  BACKGROUND_IMAGES,
  CHARACTER_NAME,
  ICON_IMAGE,
  LOGO_IMAGE,
  type Mood,
} from "./images";

/** 会話画面に必要な値。 */
type ChatScreenProps = {
  /** 画面の見出し(読み上げと、会話欄の上部に使う)。 */
  title: string;
  /** 背景の種類。 */
  mood: Mood;
  /** 吹き出しの一覧。 */
  children: React.ReactNode;
  /** 会話欄の下に置く入力欄。指定しなければ、準備中の入力欄を出す。 */
  footer?: React.ReactNode;
};

/**
 * 背景の上に、会話欄を重ねて表示する。
 * キャラクターは画像の中央にいるので、顔が隠れないように、会話欄は右側に置く。
 */
export function ChatScreen({
  title,
  mood,
  children,
  footer = <PlaceholderInput />,
}: ChatScreenProps) {
  return (
    // PC向けなので、狭い画面でもレイアウトを崩さず、横スクロールにする
    <main className="relative h-dvh min-h-[640px] min-w-[1280px] overflow-hidden bg-slate-950 text-white">
      {/* 画像は、あらかじめ軽くしてあるので、サーバーでの再変換(unoptimized で無効化)はしない */}
      <Image
        src={BACKGROUND_IMAGES[mood]}
        alt=""
        fill
        unoptimized
        loading="eager"
        className="object-cover object-top"
      />

      <header className="absolute left-6 top-6 flex flex-col items-start gap-3">
        <Image
          src={LOGO_IMAGE}
          alt={RAMEN_CONCIERGE.name}
          width={240}
          height={121}
          unoptimized
        />
        <Link
          href={RAMEN_CONCIERGE.path}
          className="rounded-full bg-slate-950/80 px-4 py-2 hover:bg-slate-800"
        >
          ← 入口へ戻る
        </Link>
      </header>

      <section
        aria-labelledby="chat-title"
        className="absolute bottom-6 right-6 top-6 flex w-[34%] flex-col gap-4 rounded-2xl bg-slate-950/80 p-5"
      >
        <h1 id="chat-title" className="text-lg font-bold">
          {title}
        </h1>
        <ul className="flex flex-1 flex-col gap-3 overflow-y-auto">
          {children}
        </ul>
        {footer}
      </section>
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
      />
      <p className="rounded-2xl rounded-tl-none bg-white px-4 py-3 text-slate-900">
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
      <p className="max-w-[80%] break-all rounded-2xl rounded-tr-none bg-orange-500 px-4 py-3 text-slate-950">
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

/** 会話の処理を作っていない画面に置く、使えない状態の入力欄。 */
function PlaceholderInput() {
  return (
    <div className="flex gap-2">
      <input
        type="text"
        aria-label="メッセージ"
        placeholder="準備中です"
        disabled
        className="flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2"
      />
      <button
        type="button"
        disabled
        className="rounded-lg bg-orange-500 px-4 py-2 font-bold text-slate-950 disabled:opacity-50"
      >
        送信
      </button>
    </div>
  );
}
