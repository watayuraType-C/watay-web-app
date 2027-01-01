/**
 * お年玉企画2027 のトップ画面(`/otoshidama2027`)。タイトルと事件の紹介、スタートボタンを表示する。
 */
import Image from "next/image";
import Link from "next/link";
import { requireOtoshidamaRole } from "@/features/otoshidama2027/require-user";
import { PRIMARY_BUTTON, Screen } from "./_components/screen";

/** ブラウザのタブ名に使う、ページの基本情報。 */
export const metadata = { title: "お年玉企画2027 | watay-web-app" };

/** 画面を横切り続ける、逃げるクマと、追いかける3人。 */
function Parade() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-36 overflow-hidden"
    >
      <div className="absolute inset-x-0 bottom-0 h-3 border-t-4 border-amber-300 bg-[#2a0810]" />
      <div className="absolute bottom-2 left-0 flex h-32 w-max animate-[oto-cross_11s_linear_infinite] items-end gap-[16vw]">
        {(["hero", "bear"] as const).map((name, i) => (
          <Image
            key={name}
            src={`/otoshidama2027/chase-${name}.webp`}
            alt=""
            width={800}
            height={675}
            unoptimized
            loading="eager"
            className="h-full w-auto animate-[oto-bob_0.4s_ease-in-out_infinite] drop-shadow-2xl"
            style={{ animationDelay: `${i * -0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
}

/** 企画の始まりの画面を表示する。役割の確認は、サーバー側で行う。 */
export default async function OtoshidamaTopPage() {
  await requireOtoshidamaRole();

  return (
    <Screen sky="festival">
      <div className="flex flex-col items-center gap-5 pb-32 lg:gap-3">
        <p className="oto-in text-sm font-bold tracking-[0.35em] text-amber-200 [--i:1] sm:text-xl">
          HAPPY NEW YEAR
        </p>
        <h1 className="oto-in text-[clamp(3.2rem,min(16vw,15svh),8.5rem)] leading-[1.05] [--i:3]">
          <span className="oto-gold block">お年玉企画</span>
          <span className="oto-gold block tracking-widest">2027</span>
        </h1>
        <p className="oto-brush oto-in [text-shadow:0_2px_8px_#3a0711] text-2xl leading-relaxed [--i:7] sm:text-4xl">
          お年玉が、盗まれた。
          <span className="block text-xl text-amber-200 sm:text-3xl">
            夜が明けるまでに、クマから取り返せ!
          </span>
        </p>
        <div className="oto-in w-full max-w-xs [--i:11]">
          <Link
            href="/otoshidama2027/intro"
            className={`${PRIMARY_BUTTON} oto-pulse text-2xl`}
          >
            追跡スタート
          </Link>
        </div>
      </div>
      <Parade />
    </Screen>
  );
}
