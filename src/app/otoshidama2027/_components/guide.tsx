/**
 * 案内役のひつじ。どの画面でも同じ役が話して、物語のつながりを伝える。
 */
import Image from "next/image";

/** 1文字ずつ現れる文章。読み上げソフトには、まとめて1つの文として伝える。 */
export function TypeText({
  text,
  delay = 0.9,
}: {
  text: string;
  /** 始まるまでの秒数。ふすまが開いてから話し始めるように、少し待つ。 */
  delay?: number;
}) {
  return (
    // 文が変わったら、最初から1文字ずつ出し直す
    <span key={text} className="oto-type">
      <span className="sr-only">{text}</span>
      {Array.from(text, (char, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{ animationDelay: `${delay + i * 0.045}s` }}
        >
          {char}
        </span>
      ))}
    </span>
  );
}

/** ひつじと吹き出しを、横に並べて表示する。 */
export function Guide({ text }: { text: string }) {
  return (
    <div className="flex w-full max-w-2xl items-end gap-3 text-left">
      <Image
        src="/otoshidama2027/char-sheep.webp"
        alt="案内役のひつじ"
        width={422}
        height={820}
        unoptimized
        loading="eager"
        // 顔が大きく見えるように、上半身だけを切り出して見せる
        className="h-24 w-20 shrink-0 animate-[oto-bob_2.4s_ease-in-out_infinite] object-cover object-top sm:h-28 sm:w-24"
      />
      <p className="oto-washi relative flex-1 px-5 py-4 text-base leading-relaxed font-bold sm:text-lg">
        <span
          aria-hidden="true"
          className="absolute bottom-6 -left-2.5 size-4 rotate-45 border-b-3 border-l-3 border-[#d9a032] bg-[#fdf3dc]"
        />
        <TypeText text={text} />
      </p>
    </div>
  );
}
