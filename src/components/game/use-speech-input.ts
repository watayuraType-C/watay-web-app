/**
 * 音声入力のフック。ブラウザ標準の音声認識(Web Speech API)で、話した言葉を文字にする。
 * 音声は、ブラウザの会社の音声認識サービス(Chrome なら Google)に送られる。このアプリのサーバーには届かない。
 * 対応していないブラウザ(Firefox など)では、`supported` が false になる(呼び出し側で、ボタンを出さない)。
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** 音声認識の結果の1件。使う部分だけを型にしている。 */
type SpeechResult = {
  isFinal: boolean;
  0: { transcript: string };
};

/** 音声認識のイベント。 */
type SpeechEvent = {
  resultIndex: number;
  results: ArrayLike<SpeechResult>;
};

/** 音声認識の本体。TypeScript の標準の型には無いので、使う部分だけを定義する。 */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

/** ブラウザの音声認識を作る関数を探す。Safari などは、`webkit` の付いた名前で用意している。 */
function findConstructor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** 対応しているかは、ブラウザでしか分からない。サーバーの描画では「非対応」として、表示のずれを防ぐ。 */
function subscribe() {
  return () => {};
}

/**
 * 音声入力を使う。
 * `onFinalText` は、話した言葉が確定するたびに、その文字を受け取る(入力欄に足すため)。
 */
export function useSpeechInput(onFinalText: (text: string) => void) {
  const supported = useSyncExternalStore(
    subscribe,
    () => findConstructor() !== null,
    () => false,
  );
  const [listening, setListening] = useState(false);
  // 話している途中の、まだ確定していない言葉
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognition = useRef<Recognition | null>(null);
  // 画面の再描画のたびに作り直さず、いつでも最新の受け取り関数を呼ぶための入れ物
  const handler = useRef(onFinalText);
  useEffect(() => {
    handler.current = onFinalText;
  });

  // 画面を離れるときは、マイクを止める
  useEffect(() => () => recognition.current?.abort(), []);

  /** 開始する。すでに聞いているときは、止める。 */
  function toggle() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Constructor = findConstructor();
    if (!Constructor) return;

    const next = new Constructor();
    next.lang = "ja-JP";
    // 話し終えても止まらず、ボタンを押すまで聞き続ける
    next.continuous = true;
    next.interimResults = true;
    next.onresult = (event) => {
      let pending = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) handler.current(result[0].transcript);
        else pending += result[0].transcript;
      }
      setInterim(pending);
    };
    next.onerror = (event) => {
      // 何も話さなかっただけ(no-speech)や、自分で止めた(aborted)ときは、エラーにしない
      if (event.error === "no-speech" || event.error === "aborted") return;
      setError(
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "マイクが使えません。ブラウザの設定で、マイクを許可してください"
          : "音声を認識できませんでした。もう一度お試しください",
      );
    };
    next.onend = () => {
      setListening(false);
      setInterim("");
    };
    recognition.current = next;
    setError(null);
    try {
      next.start();
      setListening(true);
    } catch {
      setError("音声入力を始められませんでした");
    }
  }

  return { supported, listening, interim, error, toggle };
}
