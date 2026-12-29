/**
 * お題と、両端の意味(1は何か、100は何か)を表示するカード。相談中と、めくる画面で使う。
 */
import { CARD } from "@/components/game/ui";
import type { RoundView } from "@/features/rankito/state";

/** お題のカードを表示する。 */
export function TopicCard({ round }: { round: RoundView }) {
  return (
    <section className={`${CARD} p-4`}>
      <p className="text-xs font-bold tracking-widest text-tf-muted">
        第{round.seq}問のお題
      </p>
      <h2 className="mt-1 whitespace-pre-wrap break-words text-lg font-black leading-snug">
        {round.topic}
      </h2>
      <div className="mt-3 flex items-stretch justify-between gap-3 text-sm">
        <p className="min-w-0 flex-1 break-words">
          <span className="block text-xl font-black text-tf-ink">1</span>
          {round.lowLabel}
        </p>
        <p className="min-w-0 flex-1 break-words text-right">
          <span className="block text-xl font-black text-tf-ink">100</span>
          {round.highLabel}
        </p>
      </div>
      {/* 小さい側から大きい側へ、だんだん濃くなる帯。ものさしのイメージ */}
      <div
        aria-hidden
        className="mt-2 h-1.5 rounded-full bg-linear-to-r from-tf-surface2 to-tf-accent"
      />
    </section>
  );
}

/** 並びの上下に置く、どちらの端かの目印。 */
export function EdgeLabel({
  number,
  label,
}: {
  number: number;
  label: string;
}) {
  return (
    <p className="flex items-center gap-2 text-xs font-bold text-tf-ink">
      <span className="h-px flex-1 bg-tf-accent/50" />
      <span className="min-w-0 truncate">
        {number}の側({label})
      </span>
      <span className="h-px flex-1 bg-tf-accent/50" />
    </p>
  );
}
