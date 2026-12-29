/**
 * RANKITO の、トランプのようなカードの部品。数字のカード(表)と、伏せたカード(裏)を描く。
 */

/** 角に置く、数字とマーク。トランプと同じく、左上と、逆さにした右下に置く。 */
function Corner({ number, flipped }: { number: number; flipped?: boolean }) {
  return (
    <span
      aria-hidden
      className={`absolute flex flex-col items-center text-base leading-none font-black text-tf-ink ${
        flipped ? "right-2.5 bottom-2.5 rotate-180" : "top-2.5 left-2.5"
      }`}
    >
      {number}
      <span className="text-[0.7em]">◆</span>
    </span>
  );
}

/** 自分に配られた数字の、大きなカード。 */
export function MyNumberCard({ number }: { number: number }) {
  return (
    <div className="rk-card relative mx-auto flex h-48 w-34 -rotate-2 items-center justify-center">
      <Corner number={number} />
      <span className="text-6xl font-black tabular-nums text-tf-ink">
        {number}
      </span>
      <Corner number={number} flipped />
    </div>
  );
}

/**
 * めくれる、小さな数字のカード。`number` が入ると、裏から表へ、くるっと回る。
 * 最初から開いているときは、変化が起きないので、回らずに表で出る(リロードのたびに演出が流れない)。
 */
export function FlipCard({
  number,
  alert,
}: {
  /** 数字。伏せている間は null。 */
  number: number | null;
  /** 順番が崩れたカードか。赤くして知らせる。 */
  alert: boolean;
}) {
  const face =
    "absolute inset-0 flex items-center justify-center backface-hidden";
  return (
    <span className="block h-20 w-15 shrink-0 perspective-midrange">
      <span
        className={`relative block size-full transition-transform duration-700 ease-in-out transform-3d motion-reduce:transition-none ${
          number === null ? "" : "rotate-y-180"
        }`}
      >
        <span className={`${face} rk-card-back text-2xl font-black`}>
          <span className="rounded-full bg-tf-ink px-2">?</span>
        </span>
        <span
          className={`${face} rotate-y-180 rounded-[10px] border-2 border-[#2a211c] text-3xl font-black tabular-nums ${
            alert ? "bg-red-700 text-white" : "bg-white text-tf-ink"
          }`}
        >
          {number}
        </span>
      </span>
    </span>
  );
}

/** 並びの順位。カードの左上の印として置く。 */
export function PositionMark({ position }: { position: number }) {
  return (
    <span className="flex w-7 shrink-0 flex-col items-center self-start pt-2.5 leading-none font-black text-tf-ink">
      <span className="text-xl">{position}</span>
      <span aria-hidden className="mt-0.5 text-xs">
        ◆
      </span>
    </span>
  );
}
