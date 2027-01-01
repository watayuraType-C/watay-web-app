/**
 * 挑戦1と3で、3人が正解したかを見せる部品。主催者は、1人ずつクリア扱いにできる。
 */
"use client";

import { useEffect, useRef, useTransition } from "react";
import { SEATS, type Seat } from "@/features/otoshidama2027/timer";
import { forceSeatClear } from "../actions";
import { play } from "./bear-sounds";
import { burstFrom, vibrate } from "./effects";

/** 1人分の札。正解した瞬間に、判子を押すように見せる。 */
function SeatCard({
  no,
  seat,
  done,
}: {
  no: number;
  seat: Seat;
  done: boolean;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const before = useRef(done);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    // 画面を開いた時点で正解済みの人には、音や火花を出さない
    if (done && !before.current) {
      play("coin");
      burstFrom(ref.current, { count: 70, kind: "mix" });
    }
    before.current = done;
  }, [done]);

  return (
    <li
      ref={ref}
      className={`flex flex-col items-center gap-2 rounded-2xl border-4 px-2 py-3 ${
        done
          ? "border-amber-100 bg-amber-300 text-red-900 shadow-[0_0_30px_6px_rgb(252_211_77/0.5)]"
          : "border-white/30 bg-black/50"
      }`}
    >
      <span className="font-bold">{seat}</span>
      <span
        key={String(done)}
        className="oto-display animate-[bear-pop_0.4s_ease-out] text-xl sm:text-3xl"
      >
        {done ? "○ 正解!" : "考え中…"}
      </span>
      {!done && (
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => forceSeatClear(no, seat))}
          className="rounded-full border border-white/60 bg-black/50 px-3 py-1.5 text-xs disabled:opacity-40"
        >
          クリア扱い
        </button>
      )}
    </li>
  );
}

/** 主催者用。3人が正解したかどうかだけを並べる。入力した言葉は、テレビに出さない。 */
export function SeatResults({
  no,
  solved,
}: {
  no: number;
  solved: readonly string[];
}) {
  return (
    <ul
      aria-label="3人の結果"
      className="grid w-full max-w-3xl grid-cols-3 gap-3"
    >
      {SEATS.map((seat) => (
        <SeatCard key={seat} no={no} seat={seat} done={solved.includes(seat)} />
      ))}
    </ul>
  );
}

/** 参加者用。正解した人に、残りの仲間を待っていることを伝える。 */
export function SolvedCard({ solved }: { solved: readonly string[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    vibrate([60, 40, 60, 40, 200]);
    burstFrom(ref.current, { count: 110, power: 650, kind: "mix" });
  }, []);

  const rest = SEATS.length - solved.length;
  return (
    <div
      ref={ref}
      role="status"
      className="oto-washi w-full max-w-sm animate-[bear-pop_0.45s_ease-out] px-6 py-5"
    >
      <p className="oto-display text-4xl text-red-600">○ 正解!</p>
      <p className="mt-2 font-bold">
        {rest > 0
          ? `あと${rest}人! 仲間の正解を待とう`
          : "3人とも正解しました!"}
      </p>
    </div>
  );
}
