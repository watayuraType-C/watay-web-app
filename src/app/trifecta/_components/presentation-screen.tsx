/**
 * 回答公開の画面(締め切り後、正解発表の前)。参加者ごとの上位3つを伏せて並べ、
 * 管理者がタップした人の分を、全員の画面で開く。その間に、本人が理由を話す。
 */
"use client";

import { useState } from "react";
import type {
  PresenterView,
  RoundView,
  TableStateView,
} from "@/features/trifecta/state";
import { announceResultAction, openPicksAction } from "../actions";
import { prefersReducedMotion } from "@/components/game/motion";
import { CARD, ErrorMessage, PRIMARY_BUTTON } from "./ui";
import { useAction } from "@/components/game/use-action";

/** 枠を開ける間隔(ミリ秒)。3位 → 2位 → 1位の順に、ずらして開ける。 */
const SLOT_DELAY_MS = 450;

/**
 * 回答公開の画面を表示する。管理者には、開ける操作と「正解発表」ボタンも出す。
 */
export function PresentationScreen({
  state,
  round,
  isAdmin,
  refresh,
}: {
  state: TableStateView;
  round: RoundView;
  isAdmin: boolean;
  refresh: () => Promise<void>;
}) {
  const { busy, error, run } = useAction(refresh);
  const presenters = round.presenters ?? [];
  // この画面を開いた時点で、開いていた人。リロードのたびに演出が流れないように覚えておく
  const [openedAtStart] = useState(
    () => new Set(presenters.filter((p) => p.picks).map((p) => p.userId)),
  );
  const [reduced] = useState(prefersReducedMotion);

  return (
    <div className="flex flex-col gap-4">
      <section className={`${CARD} p-4`}>
        <p className="text-xs font-bold tracking-widest text-tf-muted">
          第{round.seq}問・みんなの回答
        </p>
        <p className="mt-1 whitespace-pre-wrap break-words text-base font-black leading-snug">
          {round.question}
        </p>
      </section>

      {presenters.length === 0 && (
        <p className="text-center text-tf-muted">回答した参加者はいません</p>
      )}

      <ul className="flex flex-col gap-3">
        {presenters.map((presenter) => (
          <li key={presenter.userId}>
            <PresenterCard
              presenter={presenter}
              options={round.options}
              isMe={presenter.userId === state.me}
              animate={!reduced && !openedAtStart.has(presenter.userId)}
              // 開けられるのは、管理者だけ。開いたカードは、もう押せない
              onOpen={
                isAdmin && !presenter.picks
                  ? () =>
                      void run(() =>
                        openPicksAction(state.table.id, presenter.userId),
                      )
                  : null
              }
              busy={busy}
            />
          </li>
        ))}
      </ul>

      <ErrorMessage message={error} />

      {isAdmin ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(() => announceResultAction(state.table.id))}
          className={PRIMARY_BUTTON}
        >
          正解発表
        </button>
      ) : (
        <p className="text-center text-sm text-tf-muted">
          管理者が「正解発表」を押すと、次へ進みます
        </p>
      )}
    </div>
  );
}

/** 参加者1人分のカード。`onOpen` があれば、カード全体を押して開けられる。 */
function PresenterCard({
  presenter,
  options,
  isMe,
  animate,
  onOpen,
  busy,
}: {
  presenter: PresenterView;
  options: string[];
  isMe: boolean;
  animate: boolean;
  onOpen: (() => void) | null;
  busy: boolean;
}) {
  return (
    <div
      className={`${CARD} relative p-3 ${isMe ? "border-2 border-tf-accent" : ""}`}
    >
      <p className="flex items-center justify-between gap-2 font-black">
        <span className="min-w-0 truncate">{presenter.displayName}</span>
        {onOpen && (
          <span className="shrink-0 text-xs text-tf-muted">タップで開く</span>
        )}
      </p>
      <ol className="mt-2 flex flex-col gap-1.5">
        {[0, 1, 2].map((index) => {
          // 下の順位から開ける(3位は待ちなし、1位が最後)
          const delay = `${(2 - index) * SLOT_DELAY_MS}ms`;
          const open = presenter.picks !== null;
          return (
            <li
              key={index}
              className="relative flex min-h-11 items-start gap-3 overflow-hidden rounded-lg bg-tf-surface2 px-3 py-2.5"
            >
              <span className="shrink-0 font-black text-tf-ink">
                {index + 1}位
              </span>
              {open && (
                <span className="min-w-0 whitespace-pre-wrap break-words text-sm font-bold leading-relaxed">
                  {options[presenter.picks![index]]}
                </span>
              )}
              {/* 覆い。開くときは、アニメーションで横へ抜ける。演出しないときは、置かない */}
              {(!open || animate) && (
                <span
                  aria-hidden
                  style={open ? { animationDelay: delay } : undefined}
                  className={`tf-primary absolute inset-0 flex items-center justify-center font-black tracking-[0.5em] ${
                    open ? "animate-trifecta-uncover" : ""
                  }`}
                >
                  {index + 1}位 ？
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {onOpen && (
        // 見出しや枠のどこを押しても開くように、カード全体に重ねる
        <button
          type="button"
          disabled={busy}
          onClick={onOpen}
          aria-label={`${presenter.displayName}さんの回答を開く`}
          className="absolute inset-0 rounded-2xl"
        />
      )}
    </div>
  );
}
