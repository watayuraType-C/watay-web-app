/**
 * map の中心になる、双六のような追跡の道。スマホでは上から下へ、広い画面では左から右へ進む。
 */
import Image from "next/image";
import Link from "next/link";
import {
  CHALLENGES,
  challengeStatus,
  isAllCleared,
  type ChallengeStatus,
} from "@/features/otoshidama2027/challenges";
import { STAGES } from "@/features/otoshidama2027/story";

/** 止まる場所の数(すべての挑戦と、ゴール)。 */
const STOPS = STAGES.length + 1;

/** スマホの道の点。`[横, 縦]` で、左右に曲がりながら下る。CSS の高さ(h-36)と合わせる。 */
const TALL = Array.from({ length: STOPS }, (_, i): [number, number] => [
  i % 2 ? 78 : 22,
  i * 144 + 72,
]);

/** 広い画面の道の点。上下に曲がりながら右へ進む。CSS の位置と合わせる。 */
const WIDE = Array.from({ length: STOPS }, (_, i): [number, number] => [
  i * 100 + 50,
  i % 2 ? 148 : 72,
]);

/** 点を、なめらかな曲線でつなぐ。 */
function curve(points: [number, number][], tall: boolean): string {
  return points
    .map(([x, y], i) => {
      if (i === 0) return `M${x} ${y}`;
      const [px, py] = points[i - 1];
      return tall
        ? `C${px} ${(py + y) / 2} ${x} ${(py + y) / 2} ${x} ${y}`
        : `C${(px + x) / 2} ${py} ${(px + x) / 2} ${y} ${x} ${y}`;
    })
    .join(" ");
}

/** 道を描く。`reached` 番目の場所までは、金色に光らせる。 */
function Road({ tall, reached }: { tall: boolean; reached: number }) {
  const points = tall ? TALL : WIDE;
  const done = curve(points.slice(0, reached + 1), tall);
  // 画面の幅に合わせて伸び縮みさせても、線の太さは変えない
  const line = {
    fill: "none",
    strokeLinecap: "round",
    vectorEffect: "non-scaling-stroke",
  } as const;
  return (
    <svg
      aria-hidden="true"
      viewBox={tall ? `0 0 100 ${STOPS * 144}` : `0 0 ${STOPS * 100} 300`}
      preserveAspectRatio="none"
      className={`absolute inset-0 size-full ${tall ? "lg:hidden" : "hidden lg:block"}`}
    >
      <path d={curve(points, tall)} {...line} stroke="#0008" strokeWidth={26} />
      <path
        d={curve(points, tall)}
        {...line}
        stroke="#8b93c7"
        strokeWidth={4}
        strokeDasharray="4 16"
      />
      {reached > 0 && (
        <>
          <path d={done} {...line} stroke="#f59e0b" strokeWidth={18} />
          <path
            d={done}
            {...line}
            stroke="#fff7cc"
            strokeWidth={5}
            strokeDasharray="10 30"
            className="animate-[oto-flow_1s_linear_infinite]"
          />
        </>
      )}
    </svg>
  );
}

/** 状態ごとの、丸い絵のふちの見た目。 */
const MEDAL: Record<ChallengeStatus, string> = {
  cleared: "border-amber-300 shadow-[0_0_24px_4px_rgb(252_211_77/0.6)]",
  open: "border-white shadow-[0_0_40px_14px_rgb(255_255_255/0.75)]",
  locked: "border-slate-500",
};

/** 1つの場所。丸い絵と、名前の札を表示する。 */
function Stop({
  index,
  picture,
  status,
  label,
  title,
  note,
}: {
  index: number;
  picture: string;
  status: ChallengeStatus;
  label: string;
  title: string;
  note: string;
}) {
  const right = index % 2 === 1;
  return (
    <div
      className={`relative flex h-full w-full items-center gap-3 px-[calc(22%-3rem)] lg:flex-col lg:gap-2 lg:px-1 ${
        right ? "flex-row-reverse lg:pt-[92px]" : "lg:pt-4"
      }`}
    >
      <div className="relative shrink-0">
        {status === "open" && (
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-ping rounded-full bg-amber-200/60"
          />
        )}
        <div
          className={`relative size-24 overflow-hidden rounded-full border-[6px] bg-gradient-to-b from-indigo-400 to-indigo-950 lg:size-28 ${MEDAL[status]} ${status === "open" ? "oto-pulse" : ""}`}
        >
          <Image
            src={`/otoshidama2027/${picture}.webp`}
            alt=""
            fill
            unoptimized
            loading="eager"
            className={`object-cover ${picture.startsWith("char") ? "object-top" : ""} ${
              picture.startsWith("chase") || picture === "pochi"
                ? "object-contain p-1.5"
                : ""
            } ${status === "locked" ? "opacity-70 brightness-[0.15]" : ""}`}
          />
          {status === "locked" && (
            <span className="absolute inset-0 flex items-center justify-center text-3xl">
              🔒
            </span>
          )}
        </div>
        {status === "cleared" && (
          <span className="oto-display absolute -right-3 -bottom-1 -rotate-12 rounded-md border-2 border-white bg-red-600 px-1.5 text-sm text-white">
            突破
          </span>
        )}
      </div>
      <div
        className={`min-w-0 flex-1 rounded-xl px-3 py-2 lg:px-2 lg:w-full lg:flex-none ${
          status === "locked"
            ? "bg-black/45 text-slate-300"
            : status === "open"
              ? "oto-washi"
              : "bg-amber-300 text-red-950"
        }`}
      >
        <span className="block text-xs font-bold opacity-80">{label}</span>
        <span className="block text-base leading-snug font-black lg:text-[0.8rem]">
          {title}
        </span>
        <span className="block text-xs font-bold">{note}</span>
      </div>
    </div>
  );
}

/** 道と、すべての場所を表示する。開いている挑戦とクリア済みの挑戦は、押して入れる。 */
export function JourneyMap({ cleared }: { cleared: ReadonlySet<number> }) {
  const allCleared = isAllCleared(cleared);
  const reached = cleared.size;

  return (
    <div className="relative w-full max-w-md lg:max-w-7xl">
      <Road tall reached={reached} />
      <Road tall={false} reached={reached} />
      <ol className="relative lg:grid lg:h-[300px] lg:grid-cols-7">
        {CHALLENGES.map(({ no, title }, i) => {
          const stage = STAGES[i];
          const status = challengeStatus(no, cleared);
          const stop = (
            <Stop
              index={i}
              picture={stage.picture}
              status={status}
              label={`${stage.chapter} ${stage.place}`}
              title={title}
              note={
                status === "cleared"
                  ? `${stage.item.icon} ${stage.item.name}`
                  : status === "open"
                    ? "▶ ここへ進め!"
                    : "まだ開きません"
              }
            />
          );
          return (
            <li
              key={no}
              className="oto-in relative h-36 lg:h-full"
              style={{ ["--i" as string]: i }}
            >
              {status === "locked" ? (
                stop
              ) : (
                <Link
                  href={`/otoshidama2027/challenge/${no}`}
                  className="block h-full"
                >
                  {stop}
                </Link>
              )}
            </li>
          );
        })}
        <li
          className="oto-in relative h-36 lg:h-full"
          style={{ ["--i" as string]: STAGES.length }}
        >
          {allCleared ? (
            <Link href="/otoshidama2027/ending" className="block h-full">
              <Stop
                index={STAGES.length}
                picture="pochi"
                status="open"
                label="結末"
                title="初日の出"
                note="▶ 帰ろう!"
              />
            </Link>
          ) : (
            <Stop
              index={STAGES.length}
              picture="pochi"
              status="locked"
              label="結末"
              title="初日の出"
              note={`${STAGES.length}つ突破で開く`}
            />
          )}
        </li>
      </ol>
    </div>
  );
}
