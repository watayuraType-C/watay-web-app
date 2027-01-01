/**
 * map の画面(`/otoshidama2027/map`)。追跡の道のり、手に入れたアイテム、次に行く場所を表示する。
 */
import Link from "next/link";
import { CHALLENGES, isAllCleared } from "@/features/otoshidama2027/challenges";
import { getClearedSet } from "@/features/otoshidama2027/repository";
import {
  HOST_ROLE,
  requireOtoshidamaRole,
} from "@/features/otoshidama2027/require-user";
import { guideMessage, STAGES } from "@/features/otoshidama2027/story";
import { AutoRefresh } from "../_components/auto-refresh";
import type { Sky } from "../_components/backdrop";
import { MapCelebration } from "../_components/celebration";
import { Guide } from "../_components/guide";
import { JourneyMap } from "../_components/journey-map";
import { ResetButton } from "../_components/reset-button";
import { PRIMARY_BUTTON, Screen, SUB_BUTTON } from "../_components/screen";

/** 手に入れたアイテムの棚。まだのものは「?」にして、集める楽しみを出す。 */
function Items({ cleared }: { cleared: ReadonlySet<number> }) {
  return (
    <ul aria-label="手に入れたアイテム" className="flex gap-2 sm:gap-4">
      {STAGES.map(({ no, item }) => {
        const has = cleared.has(no);
        return (
          <li
            key={no}
            title={has ? item.name : "まだ見つかっていません"}
            className={`flex size-11 items-center justify-center rounded-xl border-2 text-2xl sm:size-16 sm:text-3xl ${
              has
                ? "border-amber-200 bg-gradient-to-b from-amber-200 to-amber-500 shadow-[0_0_18px_rgb(252_211_77/0.7)]"
                : "border-dashed border-slate-400/60 bg-black/40 text-slate-400"
            }`}
          >
            <span aria-hidden="true">{has ? item.icon : "?"}</span>
            <span className="sr-only">{has ? item.name : "未入手"}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** 追跡の道のりを表示する。 */
export default async function MapPage() {
  const role = await requireOtoshidamaRole();
  const cleared = await getClearedSet();
  const allCleared = isAllCleared(cleared);
  const isHost = role === HOST_ROLE;

  return (
    <Screen sky={allCleared ? "sunrise" : (Math.min(cleared.size, 5) as Sky)}>
      <AutoRefresh />
      <MapCelebration
        cleared={[...cleared].sort((a, b) => a - b)}
        isHost={isHost}
      />
      <h1 className="text-4xl sm:text-5xl">
        <span className="oto-gold">お年玉への道</span>
      </h1>
      <Guide text={guideMessage(cleared.size)} />
      <JourneyMap cleared={cleared} />
      <div className="oto-panel flex flex-col items-center gap-2 px-5 py-4">
        <p className="font-bold">
          手に入れたもの {cleared.size} / {CHALLENGES.length}
          <span className="ml-3 text-sm text-amber-200">
            あなたの役割: {role}
          </span>
        </p>
        <Items cleared={cleared} />
      </div>
      {allCleared && (
        <Link
          href="/otoshidama2027/ending"
          className={`${PRIMARY_BUTTON} oto-pulse`}
        >
          エンディングへ
        </Link>
      )}
      {allCleared && (
        <Link href="/otoshidama2027/replay" className={SUB_BUTTON}>
          もう一度遊ぶ(1人用)
        </Link>
      )}
      {isHost && <ResetButton />}
    </Screen>
  );
}
