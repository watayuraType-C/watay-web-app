/**
 * 1人用の「もう一度遊ぶ」の入口(`/otoshidama2027/replay`)。6つのゲームから選ぶ。
 */
import Image from "next/image";
import Link from "next/link";
import { CHALLENGES } from "@/features/otoshidama2027/challenges";
import { requireReplay } from "@/features/otoshidama2027/require-replay";
import { STAGES } from "@/features/otoshidama2027/story";
import { Screen } from "../_components/screen";

/** ゲームの一覧を表示する。 */
export default async function ReplayMenuPage() {
  await requireReplay();

  return (
    <Screen sky="festival">
      <div>
        <h1 className="text-4xl sm:text-5xl">
          <span className="oto-gold">もう一度遊ぶ</span>
        </h1>
        <p className="mt-2 font-bold">
          1人で何度でも遊べます。本番の記録は変わりません
        </p>
      </div>
      <ul className="grid w-full max-w-4xl grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {CHALLENGES.map(({ no, title }, i) => (
          <li key={no} className="oto-in" style={{ ["--i" as string]: i }}>
            <Link
              href={`/otoshidama2027/replay/${no}`}
              className="oto-washi flex h-full flex-col items-center gap-2 p-3"
            >
              <span className="relative block aspect-video w-full overflow-hidden rounded-xl bg-gradient-to-b from-indigo-400 to-indigo-950">
                <Image
                  src={`/otoshidama2027/${STAGES[i].picture}.webp`}
                  alt=""
                  fill
                  unoptimized
                  className={
                    STAGES[i].picture.startsWith("chase")
                      ? "object-contain p-1"
                      : "object-cover object-top"
                  }
                />
              </span>
              <span className="font-black sm:text-lg">{title}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/otoshidama2027/map" className="underline">
        map へ戻る
      </Link>
    </Screen>
  );
}
