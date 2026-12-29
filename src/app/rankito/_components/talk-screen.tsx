/**
 * 相談の画面。自分の数字を見て「たとえ」を書き、みんなのたとえを見ながら話し合う。
 * 並べ替えと確定は、管理者だけができる。
 */
"use client";

import { useState } from "react";
import { SortableList } from "@/components/game/sortable-list";
import {
  CARD,
  ErrorMessage,
  INPUT,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from "@/components/game/ui";
import { useAction } from "@/components/game/use-action";
import { MAX_HINT_LENGTH } from "@/features/rankito/schema";
import type {
  CardView,
  RankitoStateView,
  RoundView,
} from "@/features/rankito/state";
import {
  cancelRoundAction,
  confirmOrderAction,
  reorderCardsAction,
  saveHintAction,
} from "../actions";
import { MyNumberCard, PositionMark } from "./playing-card";
import { EdgeLabel, TopicCard } from "./topic-card";

/** 相談の画面を表示する。 */
export function TalkScreen({
  state,
  round,
  isAdmin,
  refresh,
}: {
  state: RankitoStateView;
  round: RoundView;
  isAdmin: boolean;
  refresh: () => Promise<void>;
}) {
  const myCard = round.cards.find((card) => card.userId === state.me);

  return (
    <div className="flex flex-col gap-4">
      <TopicCard round={round} />
      {round.myNumber !== null && myCard ? (
        <HintForm
          tableId={state.table.id}
          number={round.myNumber}
          saved={myCard.hint}
          refresh={refresh}
        />
      ) : (
        <p className={`${CARD} px-4 py-4 text-center text-sm text-tf-muted`}>
          今回は、見ているだけの参加です
        </p>
      )}
      {isAdmin ? (
        <AdminOrder state={state} round={round} refresh={refresh} />
      ) : (
        <CardOrder
          me={state.me}
          round={round}
          order={round.cards.map((card) => card.userId)}
        />
      )}
    </div>
  );
}

/** 自分の数字と、たとえの入力欄。 */
function HintForm({
  tableId,
  number,
  saved,
  refresh,
}: {
  tableId: string;
  number: number;
  /** 保存済みのたとえ。まだなら null。 */
  saved: string | null;
  refresh: () => Promise<void>;
}) {
  // 入力中の文字は、手元だけで持つ。2秒ごとの取得で、書きかけが消えないようにするため
  const [hint, setHint] = useState(saved ?? "");
  const { busy, error, run } = useAction(refresh);
  const unchanged = hint.trim() === (saved ?? "");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void run(() => saveHintAction(tableId, hint));
      }}
      className={`${CARD} flex flex-col gap-3 p-4`}
    >
      <div className="text-center">
        <p className="mb-3 text-xs font-bold text-tf-muted">
          あなたの数字(口に出さないで!)
        </p>
        <MyNumberCard number={number} />
      </div>
      <label className="text-xs font-bold text-tf-muted" htmlFor="hint">
        この数字を、お題でたとえると?
      </label>
      <input
        id="hint"
        value={hint}
        onChange={(event) => setHint(event.target.value)}
        maxLength={MAX_HINT_LENGTH}
        placeholder="例: 片方だけの靴下"
        autoComplete="off"
        className={INPUT}
      />
      <button
        type="submit"
        disabled={busy || hint.trim() === "" || unchanged}
        className={PRIMARY_BUTTON}
      >
        {busy
          ? "送っています…"
          : saved === null
            ? "このたとえで出す"
            : unchanged
              ? "出しました ✓"
              : "たとえを変更する"}
      </button>
      <ErrorMessage message={error} />
    </form>
  );
}

/** 管理者の並べ替えと、確定・中止。 */
function AdminOrder({
  state,
  round,
  refresh,
}: {
  state: RankitoStateView;
  round: RoundView;
  refresh: () => Promise<void>;
}) {
  // 並べ替えは管理者だけがするので、手元の並びを正とする。
  // 2秒ごとの取得で上書きすると、動かした直後に、古い並びへ一瞬戻って見えることがあるため
  const [order, setOrder] = useState(() =>
    round.cards.map((card) => card.userId),
  );
  const move = useAction(refresh);
  const finish = useAction(refresh);
  const tableId = state.table.id;
  const waiting = round.cards.filter((card) => card.hint === null).length;

  return (
    <>
      <CardOrder
        me={state.me}
        round={round}
        order={order}
        onChange={setOrder}
        onCommit={(next) =>
          void move.run(() => reorderCardsAction(tableId, next))
        }
      />
      <ErrorMessage message={move.error} />
      <button
        type="button"
        disabled={finish.busy || waiting > 0}
        onClick={() => {
          if (!window.confirm("この並びで確定しますか? あとから変えられません"))
            return;
          void finish.run(() => confirmOrderAction(tableId, order));
        }}
        className={PRIMARY_BUTTON}
      >
        {waiting > 0
          ? `たとえを待っています(あと${waiting}人)`
          : "この並びで確定"}
      </button>
      <button
        type="button"
        disabled={finish.busy}
        onClick={() => {
          if (!window.confirm("このゲームを中止しますか? 点は付きません"))
            return;
          void finish.run(() => cancelRoundAction(tableId));
        }}
        className={SECONDARY_BUTTON}
      >
        このゲームを中止
      </button>
      <ErrorMessage message={finish.error} />
    </>
  );
}

/** 全員のカードの並び。`onChange` を渡すと、並べ替えができる(管理者用)。 */
function CardOrder({
  me,
  round,
  order,
  onChange,
  onCommit,
}: {
  me: string;
  round: RoundView;
  /** カードの並び(ユーザーID。小さい側が先頭)。 */
  order: string[];
  onChange?: (order: string[]) => void;
  onCommit?: (order: string[]) => void;
}) {
  // 並べ替えの部品は、番号で行を区別する。並びが変わっても番号が変わらないように、IDの順で固定する
  const cards = [...round.cards].sort((a, b) => (a.userId < b.userId ? -1 : 1));
  const toIds = (indexes: number[]) => indexes.map((i) => cards[i].userId);

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-bold text-tf-muted">
        {onChange
          ? "話し合って、小さい順に並べる(≡ をつかんで動かす)"
          : "いまの並び(管理者が動かします)"}
      </h2>
      <EdgeLabel number={1} label={round.lowLabel} />
      <SortableList
        order={order.map((id) => cards.findIndex((c) => c.userId === id))}
        labels={cards.map((card) => card.displayName)}
        renderItem={(index) => (
          <HintLabel card={cards[index]} isMe={cards[index].userId === me} />
        )}
        // 見るだけのときは、右端に持ち手がないので、文字が飾り枠に重ならないように余白を取る
        rowClassName={`rk-card min-h-20 ${onChange ? "" : "[&&]:pr-4"}`}
        tilt
        renderPosition={(position) => <PositionMark position={position} />}
        readOnly={!onChange}
        onChange={(next) => onChange?.(toIds(next))}
        onCommit={(next) => onCommit?.(toIds(next))}
      />
      <EdgeLabel number={100} label={round.highLabel} />
    </section>
  );
}

/** カード1枚の中身。名前と、たとえ。 */
function HintLabel({ card, isMe }: { card: CardView; isMe: boolean }) {
  return (
    <>
      <span className="block truncate text-xs text-tf-muted">
        {card.displayName}
        {isMe && "(自分)"}
      </span>
      {card.hint === null ? (
        <span className="text-tf-muted">考え中…</span>
      ) : (
        <span className="text-lg leading-snug font-black">{card.hint}</span>
      )}
    </>
  );
}
