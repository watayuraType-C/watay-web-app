/**
 * 並べ替えができる一覧。持ち手(≡)をドラッグ(PCはマウス、スマホは指)して、上から順位を決める。
 * 持ち手にフォーカスして上下キーを押しても、1つずつ動かせる(キーボード操作のため)。
 * 長い文章の選択肢も読めるように、各行は折り返して、文字量に合わせて高さが変わる。
 *
 * 外部のライブラリは使わず、ブラウザ標準のポインター操作(Pointer Events: マウスも指も同じ仕組みで扱える)で作っている。
 */
"use client";

import { useRef, useState, type ReactNode } from "react";

/** 行と行の間の余白(px)。見た目の `gap-2`(8px)と同じにしておく。 */
const GAP = 8;

/** 行の傾き(度)。大きくすると読みにくいので、ごくわずかにする。 */
const TILTS = [-0.9, 0.7, -0.4, 1, -0.7, 0.5];

/** ドラッグ中の情報。 */
type Drag = {
  /** 動かしている行(選択肢の番号)。 */
  item: number;
  /** 行の上端から、つかんだ位置までの距離。行が、つかんだ位置に付いてくるようにするため。 */
  grabOffset: number;
  /** ドラッグを始めた時点での、各行の高さ。 */
  heights: Map<number, number>;
  /** 区切り線の高さ。 */
  dividerHeight: number;
  /** 一覧の上端から見た、いまの指(マウス)の縦の位置。 */
  pointerY: number;
};

/**
 * 並びの順に、各行の上端の位置(一覧の上端から)を求める。
 * 上位の区切り線(`topCount` 番目の行の手前)の分も、足している。
 */
function rowTops(
  order: readonly number[],
  heights: Map<number, number>,
  dividerHeight: number,
  topCount: number,
): number[] {
  const tops: number[] = [];
  let y = 0;
  order.forEach((item, index) => {
    if (index === topCount) y += dividerHeight + GAP;
    tops.push(y);
    y += (heights.get(item) ?? 0) + GAP;
  });
  return tops;
}

/**
 * 並べ替えができる一覧を表示する。`order` は、選択肢の番号を、上から順に並べたもの。
 * 並びが変わるたびに、`onChange` で新しい並びを知らせる(状態は、呼び出し側が持つ)。
 */
export function SortableList({
  order,
  labels,
  topCount = 0,
  dividerLabel,
  onChange,
  onCommit,
  readOnly = false,
  renderItem,
  rowClassName,
  tilt = false,
  renderPosition,
}: {
  order: number[];
  labels: string[];
  /** 目立たせる上位の数(採点の対象など)。この数の下に、区切り線を入れる。省略すると、区切らない。 */
  topCount?: number;
  dividerLabel?: string;
  onChange: (order: number[]) => void;
  /** 1回の操作(ドラッグ、またはキー)が終わったときに、最後の並びを知らせる。サーバーへの保存に使う。 */
  onCommit?: (order: number[]) => void;
  /** 見るだけにする(持ち手を出さない)。 */
  readOnly?: boolean;
  /** 行の中身。省略すると、`labels` の文字をそのまま出す。 */
  renderItem?: (item: number) => ReactNode;
  /** 行の枠と背景のクラス。省略すると、標準の見た目(上位だけ強調)になる。 */
  rowClassName?: string;
  /** 手で置いたカードのように、行をわずかに傾ける。 */
  tilt?: boolean;
  /** 順位の見た目。省略すると、丸いバッジにする。 */
  renderPosition?: (position: number) => ReactNode;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const dividerRef = useRef<HTMLLIElement>(null);
  const rowRefs = useRef(new Map<number, HTMLLIElement>());
  const [drag, setDrag] = useState<Drag | null>(null);
  // 操作中かの目印。続けて届くイベントでも、すぐ最新の値を読めるように、state とは別に持つ
  const dragging = useRef(false);

  /** 持ち手をつかんだ。各行の大きさを測り、つかんだ位置を覚える。 */
  function startDrag(
    event: React.PointerEvent<HTMLButtonElement>,
    item: number,
  ) {
    // 以降の動きを、指(マウス)が持ち手の外に出ても、この持ち手が受け取れるようにする
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    dragging.current = true;

    const heights = new Map(
      order.map((id) => [id, rowRefs.current.get(id)?.offsetHeight ?? 56]),
    );
    const dividerHeight = dividerRef.current?.offsetHeight ?? 0;
    const listTop = listRef.current?.getBoundingClientRect().top ?? 0;
    const pointerY = event.clientY - listTop;
    const tops = rowTops(order, heights, dividerHeight, topCount);
    setDrag({
      item,
      heights,
      dividerHeight,
      pointerY,
      grabOffset: pointerY - tops[order.indexOf(item)],
    });
  }

  /** つかんだまま動かした。行が付いてきて、他の行を越えたら、並びを入れ替える。 */
  function moveDrag(event: React.PointerEvent<HTMLButtonElement>) {
    if (!drag) return;
    const listTop = listRef.current?.getBoundingClientRect().top ?? 0;
    const pointerY = event.clientY - listTop;
    const height = drag.heights.get(drag.item) ?? 0;
    // 動かしている行の中心の位置
    const center = pointerY - drag.grabOffset + height / 2;

    // 動かしている行を、各位置に入れてみて、中心がいちばん近くなる位置を選ぶ
    const others = order.filter((id) => id !== drag.item);
    let best = order.indexOf(drag.item);
    let bestDistance = Infinity;
    for (let index = 0; index < order.length; index++) {
      const candidate = [
        ...others.slice(0, index),
        drag.item,
        ...others.slice(index),
      ];
      const top = rowTops(
        candidate,
        drag.heights,
        drag.dividerHeight,
        topCount,
      )[index];
      const distance = Math.abs(center - (top + height / 2));
      if (distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    }
    if (best !== order.indexOf(drag.item)) {
      onChange([...others.slice(0, best), drag.item, ...others.slice(best)]);
    }
    setDrag({ ...drag, pointerY });
  }

  /** 指(マウス)を離した、または操作が中断された。 */
  function endDrag() {
    // 離したときは、複数のイベントが続けて届くので、最初の1回だけを、操作の終わりとして扱う
    if (dragging.current) onCommit?.(order);
    dragging.current = false;
    setDrag(null);
  }

  /** 1つ上(`-1`)または下(`+1`)へ動かす。 */
  function step(item: number, delta: -1 | 1) {
    const from = order.indexOf(item);
    const to = from + delta;
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
    onCommit?.(next);
  }

  // 動かしている行が、いまの並びの自然な位置から、どれだけずれて表示されるか
  let dragShift = 0;
  if (drag) {
    const tops = rowTops(order, drag.heights, drag.dividerHeight, topCount);
    dragShift =
      drag.pointerY - drag.grabOffset - tops[order.indexOf(drag.item)];
  }

  return (
    // 行は、DOM上の並びを変えずに、CSSの order で見た目の順番だけを変える。
    // DOMの並びを変えると、操作中の持ち手が付け替えられて、ドラッグが途切れることがあるため
    <ol ref={listRef} className="relative flex flex-col gap-2">
      {labels.map((label, item) => {
        const index = order.indexOf(item);
        const isTop = index < topCount;
        const isDragged = drag?.item === item;
        return (
          <li
            key={item}
            ref={(element) => {
              if (element) rowRefs.current.set(item, element);
              else rowRefs.current.delete(item);
            }}
            // 偶数にして、間に区切り線(奇数)を差し込めるようにする
            style={{
              order: index * 2,
              // 傾きは、行ごとに決まった値にする(並べ替えても、そのカードの傾きは変わらない)。
              // ドラッグの移動(transform)とぶつからないよう、別のプロパティ(rotate)で指定する
              rotate:
                tilt && !isDragged
                  ? `${TILTS[item % TILTS.length]}deg`
                  : undefined,
              transform: isDragged
                ? `translateY(${dragShift}px) scale(1.02)`
                : undefined,
            }}
            className={`flex min-h-12 select-none items-stretch gap-2 py-0.5 pr-0.5 pl-2.5 ${
              rowClassName ??
              `rounded-2xl border-2 backdrop-blur-md transition-colors ${
                isTop
                  ? "border-tf-accent bg-tf-accent/12 shadow-sm"
                  : "border-tf-line bg-tf-surface/70"
              }`
            } ${isDragged ? "relative z-10 shadow-2xl shadow-black/60" : ""}`}
          >
            {renderPosition ? (
              renderPosition(index + 1)
            ) : (
              <span
                className={`mt-2 flex size-7 shrink-0 items-center justify-center self-start rounded-full text-sm font-black ${
                  isTop
                    ? "bg-tf-accent text-tf-on-accent shadow"
                    : "bg-tf-surface2 text-tf-muted"
                }`}
              >
                {index + 1}
              </span>
            )}
            {/* 長い文章でも読めるように、折り返して全文を出す。選択肢に入れた改行も、そのまま表示する */}
            <span className="min-w-0 flex-1 whitespace-pre-wrap break-words py-2.5 text-sm leading-relaxed">
              {renderItem ? renderItem(item) : label}
            </span>
            {/* 持ち手。行の右端いっぱいの高さにして、背の高い行でもつかみやすくする。
                touch-none で、この部分に触れている間だけ、ページのスクロールを止める。
                ↑↓キーでも動かせる(キーボードだけで操作する人のため) */}
            {!readOnly && (
              <button
                type="button"
                aria-label={`${label}を並べ替える(いま${index + 1}位。ドラッグ、または上下キーで動かす)`}
                onPointerDown={(event) => startDrag(event, item)}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onLostPointerCapture={endDrag}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowUp" && event.key !== "ArrowDown")
                    return;
                  // ページのスクロールを止めて、並べ替えだけをする
                  event.preventDefault();
                  step(item, event.key === "ArrowUp" ? -1 : 1);
                }}
                className={`w-10 shrink-0 touch-none self-stretch rounded-xl text-xl text-tf-muted hover:bg-tf-surface2 focus-visible:outline-2 focus-visible:outline-tf-accent ${
                  isDragged ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                ≡
              </button>
            )}
          </li>
        );
      })}
      {/* 上位(採点の対象)と、それ以外の区切り。3位の行と4位の行の間に、order で差し込む */}
      {topCount > 0 && (
        <li
          ref={dividerRef}
          aria-hidden
          style={{ order: topCount * 2 - 1 }}
          className="flex items-center gap-2 text-xs font-bold text-tf-ink"
        >
          <span className="h-px flex-1 bg-tf-accent/50" />
          {dividerLabel}
          <span className="h-px flex-1 bg-tf-accent/50" />
        </li>
      )}
    </ol>
  );
}
