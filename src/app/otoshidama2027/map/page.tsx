/**
 * map の画面(`/otoshidama2027/map`)。進み具合と、次に挑戦する場所を表示する。
 */
import Link from "next/link";
import {
  CHALLENGES,
  challengeStatus,
  isAllCleared,
  type ChallengeStatus,
} from "@/features/otoshidama2027/challenges";
import { getClearedSet } from "@/features/otoshidama2027/repository";
import {
  HOST_ROLE,
  requireOtoshidamaRole,
} from "@/features/otoshidama2027/require-user";
import { AutoRefresh } from "../_components/auto-refresh";
import { ResetButton } from "../_components/reset-button";
import { PRIMARY_BUTTON, Screen } from "../_components/screen";

/** 状態ごとの、印と説明と見た目。遠くのテレビでも見分けられるように、色と文字の両方を変える。 */
const STATUS_STYLES: Record<
  ChallengeStatus,
  { mark: string; label: string; className: string }
> = {
  cleared: {
    mark: "✓",
    label: "クリア!",
    className: "bg-amber-300 text-red-950",
  },
  open: {
    mark: "▶",
    label: "挑戦できます",
    className: "bg-white text-red-900 ring-4 ring-amber-300",
  },
  locked: {
    mark: "🔒",
    label: "まだ開きません",
    className: "bg-black/30 text-amber-50/60",
  },
};

/** 5つの挑戦を順に並べて表示する。開いている挑戦とクリア済みの挑戦は、押して入れる。 */
export default async function MapPage() {
  const role = await requireOtoshidamaRole();
  const cleared = await getClearedSet();

  return (
    <Screen>
      <AutoRefresh />
      <h1 className="text-3xl font-black text-amber-300">お年玉への道</h1>
      <p className="text-sm">
        クリア {cleared.size} / {CHALLENGES.length}(あなたの役割: {role})
      </p>
      <ol className="flex w-full max-w-md flex-col gap-4">
        {CHALLENGES.map((challenge) => {
          const status = challengeStatus(challenge.no, cleared);
          const { mark, label, className } = STATUS_STYLES[status];
          const card = (
            <span
              className={`flex items-center gap-4 rounded-2xl px-5 py-4 text-left ${className}`}
            >
              <span aria-hidden className="w-8 text-center text-2xl font-black">
                {mark}
              </span>
              <span>
                <span className="block text-lg font-bold">
                  {challenge.no}. {challenge.title}
                </span>
                <span className="block text-sm">{label}</span>
              </span>
            </span>
          );
          return (
            <li key={challenge.no}>
              {status === "locked" ? (
                card
              ) : (
                <Link
                  href={`/otoshidama2027/challenge/${challenge.no}`}
                  className="block"
                >
                  {card}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      {isAllCleared(cleared) && (
        <Link href="/otoshidama2027/ending" className={PRIMARY_BUTTON}>
          エンディングへ
        </Link>
      )}
      {role === HOST_ROLE && <ResetButton />}
    </Screen>
  );
}
