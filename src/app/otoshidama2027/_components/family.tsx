/**
 * じっちゃん、ばあちゃんたちが、並んで踊って喜ぶ絵。結末の画面で使う。
 */
import Image from "next/image";

/** 並べる人。左から順に表示する。 */
const MEMBERS = [
  { name: "grandfather", alt: "踊るじっちゃん" },
  { name: "grandmother", alt: "踊るばあちゃん" },
  { name: "sheep", alt: "ほっとしたひつじ" },
  { name: "mother", alt: "応援するお母さん" },
] as const;

/** 全員を横に並べ、少しずつずらして踊らせる。 */
export function Family({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex items-end justify-center gap-1 sm:gap-6 ${className}`}
    >
      {MEMBERS.map(({ name, alt }, i) => (
        <Image
          key={name}
          src={`/otoshidama2027/char-${name}.webp`}
          alt={alt}
          width={430}
          height={820}
          unoptimized
          loading="eager"
          className="h-full w-auto min-w-0 origin-bottom animate-[oto-dance_1.2s_ease-in-out_infinite] object-contain drop-shadow-xl"
          style={{ animationDelay: `${i * -0.3}s` }}
        />
      ))}
    </div>
  );
}
