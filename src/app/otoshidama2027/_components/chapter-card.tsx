/**
 * 挑戦に入ったときに、画面いっぱいに見せる「第○章」の題名。数秒で自動的に消える。
 */
import Image from "next/image";
import type { Stage } from "@/features/otoshidama2027/story";

/** 章の題名を表示する。下の操作を邪魔しないように、触れても反応しない。 */
export function ChapterCard({ stage, title }: { stage: Stage; title: string }) {
  return (
    <div
      aria-hidden="true"
      className="oto-chapter pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 overflow-hidden bg-[#12061a]/95 px-6 text-center"
    >
      <div className="oto-rays absolute aspect-square w-[max(120vw,120vh)]" />
      <Image
        src={`/otoshidama2027/${stage.picture}.webp`}
        alt=""
        width={800}
        height={700}
        unoptimized
        loading="eager"
        className="absolute inset-x-0 bottom-0 mx-auto h-[45vh] w-auto max-w-none object-contain object-bottom opacity-30"
      />
      <p className="oto-brush oto-in text-3xl text-amber-200 [--i:3] sm:text-5xl">
        {stage.chapter} {stage.place}
      </p>
      <p className="oto-in text-[clamp(2.2rem,9vw,6rem)] leading-tight [--i:6]">
        <span className="oto-gold">{title}</span>
      </p>
      <p className="oto-in max-w-xl text-lg leading-relaxed font-bold [--i:10] sm:text-2xl">
        {stage.lead}
      </p>
    </div>
  );
}
