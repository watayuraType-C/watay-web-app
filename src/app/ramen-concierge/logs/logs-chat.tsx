/**
 * 記録の管理の会話画面。一覧、修正、削除を表示する。進み方は logs-flow.ts に任せる。
 */
"use client";

import Link from "next/link";
import { useEffect, useReducer, useState, useTransition } from "react";
import {
  filterLogs,
  logsFlow,
  type EditDraft,
  type EditItem,
  type LogsState,
  type LogView,
} from "@/features/ramen/logs-flow";
import { EMPTY_TASTE } from "@/features/ramen/schema";
import {
  CharacterBubble,
  ChatScreen,
  GoogleMapsAttribution,
} from "../_components/chat-screen";
import type { Mood } from "../_components/images";
import { analyzeTaste } from "../register/actions";
import { TasteSummary } from "../register/taste-summary";
import { removeLog, saveChanges } from "./actions";

/** ボタンの見た目。 */
const BUTTON_CLASS =
  "rounded-lg border border-slate-400 px-4 py-2 disabled:opacity-50";
/** 保存や削除を実行するボタンの見た目。 */
const PRIMARY_CLASS =
  "rounded-lg bg-orange-500 px-4 py-2 font-bold text-slate-950 disabled:opacity-50";
/** 白いカードの見た目。 */
const CARD_CLASS = "flex flex-col gap-2 rounded-xl bg-white p-4 text-slate-900";

/** 直せる項目と、その名前。 */
const ITEMS: [EditItem, string][] = [
  ["dishName", "料理名"],
  ["rating", "星"],
  ["comment", "感想"],
];

/** 画面の状態に合わせた、らーなびちゃんのせりふ。 */
function question(state: LogsState, count: number): string {
  switch (state.mode) {
    case "list":
      if (state.notice === "saved") return "直したよ!";
      if (state.notice === "deleted") return "削除したよ。";
      return count > 0
        ? "これがあなたの記録だよ。"
        : "まだ記録がないよ。食べたラーメンを登録してね。";
    case "menu":
      return "どこを直す?";
    case "dishName":
      return "正しい料理名を教えて。";
    case "rating":
      return "星はいくつ?";
    case "comment":
      return "新しい感想を教えて!";
    case "confirm":
      return "この内容で保存していい?";
    case "delete":
      return "この記録を削除する? 元には戻せないよ。";
  }
}

/** 店名を、Google Maps の帰属表示と一緒に表示する。 */
function ShopName({ name }: { name: string | null }) {
  if (name === null) {
    return <p className="font-bold">店名を取得できません</p>;
  }
  return (
    <div>
      <p className="font-bold">{name}</p>
      <GoogleMapsAttribution onLight />
    </div>
  );
}

/** 記録の内容(料理名、星、感想、味の特徴)を表示する。 */
function LogBody({ log }: { log: EditDraft }) {
  return (
    <>
      <p className="break-all">
        {log.dishName} <span className="font-bold">★{log.rating}</span>
      </p>
      <p className="break-all text-sm">{log.comment}</p>
      {log.taste ? (
        <TasteSummary taste={log.taste} />
      ) : (
        <p className="text-sm">味の特徴を整理しているよ…</p>
      )}
    </>
  );
}

/** 記録の管理に必要な値。 */
type LogsChatProps = {
  /** このページの記録。 */
  logs: LogView[];
  page: number;
  pageCount: number;
};

/**
 * 記録の一覧と、選んだ記録の修正・削除を表示する。
 */
export function LogsChat({ logs, page, pageCount }: LogsChatProps) {
  const [state, dispatch] = useReducer(logsFlow, { mode: "list" });
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [input, setInput] = useState("");
  const draft = "draft" in state ? state.draft : undefined;
  const isTextMode = state.mode === "dishName" || state.mode === "comment";
  const shown = filterLogs(logs, query);

  // 料理名や感想を直したら、確認の前に、味の特徴を作り直す
  const needsTaste = state.mode === "confirm" && !draft?.taste;
  const dishName = draft?.dishName;
  const comment = draft?.comment;
  useEffect(() => {
    if (!needsTaste || !dishName || !comment) return;
    startTransition(async () => {
      const taste = await analyzeTaste(dishName, comment).catch(
        () => EMPTY_TASTE,
      );
      dispatch({ type: "taste", taste });
    });
  }, [needsTaste, dishName, comment]);

  let mood: Mood = "waiting";
  if (isPending) mood = "thinking";
  else if (state.mode === "confirm" || state.mode === "delete") {
    mood = "suggesting";
  } else if (state.mode === "list" && state.notice === "saved") {
    mood = "happy";
  }

  /** サーバーの処理を呼び、成功したら次の状態にする。 */
  function run(
    action: () => Promise<{ ok: boolean }>,
    done: "saved" | "deleted",
  ) {
    startTransition(async () => {
      const { ok } = await action().catch(() => ({ ok: false }));
      dispatch({ type: ok ? done : "failed" });
    });
  }

  /** 直す料理名や感想を送る。 */
  function send(event: React.FormEvent) {
    event.preventDefault();
    dispatch({ type: "text", text: input });
    setInput("");
  }

  const footer = isTextMode ? (
    <form onSubmit={send} className="flex gap-2">
      <input
        type="text"
        aria-label="メッセージ"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        maxLength={state.mode === "dishName" ? 100 : 2000}
        className="flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2"
      />
      <button type="submit" className={PRIMARY_CLASS}>
        送信
      </button>
    </form>
  ) : (
    <input
      type="search"
      aria-label="絞り込み"
      value={query}
      onChange={(event) => setQuery(event.target.value)}
      disabled={state.mode !== "list"}
      placeholder="店名・料理名で、このページを絞り込む"
      className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 disabled:opacity-50"
    />
  );

  return (
    <ChatScreen title="記録の管理" mood={mood} footer={footer}>
      <CharacterBubble>{question(state, logs.length)}</CharacterBubble>
      {"error" in state && state.error && (
        <CharacterBubble>
          うまくいかなかったよ。もう一度ためしてね。
        </CharacterBubble>
      )}

      {state.mode === "list" &&
        shown.map((log) => (
          <li key={log.id} className={CARD_CLASS}>
            <ShopName name={log.shopName} />
            <LogBody log={log} />
            <div className="flex items-center gap-2">
              <span className="flex-1 text-sm text-slate-500">
                {log.createdDate}
              </span>
              <button
                type="button"
                onClick={() => dispatch({ type: "edit", target: log })}
                className={BUTTON_CLASS}
              >
                修正
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: "delete", target: log })}
                className={BUTTON_CLASS}
              >
                削除
              </button>
            </div>
          </li>
        ))}
      {state.mode === "list" && logs.length > 0 && shown.length === 0 && (
        <CharacterBubble>当てはまる記録がないよ。</CharacterBubble>
      )}
      {state.mode === "list" && pageCount > 1 && (
        <li className="flex items-center justify-between">
          {page > 1 ? (
            <Link href={`?page=${page - 1}`} className={BUTTON_CLASS}>
              新しい記録
            </Link>
          ) : (
            <span />
          )}
          <span>
            {page} / {pageCount}
          </span>
          {page < pageCount ? (
            <Link href={`?page=${page + 1}`} className={BUTTON_CLASS}>
              古い記録
            </Link>
          ) : (
            <span />
          )}
        </li>
      )}

      {state.mode === "menu" && (
        <li className="flex gap-2">
          {ITEMS.map(([item, label]) => (
            <button
              key={item}
              type="button"
              onClick={() => dispatch({ type: "pickItem", item })}
              className={BUTTON_CLASS}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => dispatch({ type: "cancel" })}
            className={BUTTON_CLASS}
          >
            やめる
          </button>
        </li>
      )}

      {state.mode === "rating" && (
        <li className="flex gap-2">
          {[1, 2, 3, 4, 5].map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() => dispatch({ type: "rating", rating })}
              className={BUTTON_CLASS}
            >
              ★{rating}
            </button>
          ))}
        </li>
      )}

      {state.mode === "confirm" && (
        <li className={CARD_CLASS}>
          <ShopName name={state.target.shopName} />
          <p className="text-sm font-bold">変更前</p>
          <LogBody log={state.target} />
          <p className="border-t border-slate-300 pt-2 text-sm font-bold">
            変更後
          </p>
          <LogBody log={state.draft} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isPending || !state.draft.taste}
              onClick={() => {
                const { taste, ...values } = state.draft;
                if (!taste) return;
                run(
                  () => saveChanges(state.target.id, { ...values, taste }),
                  "saved",
                );
              }}
              className={PRIMARY_CLASS}
            >
              保存
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => dispatch({ type: "editMore" })}
              className={BUTTON_CLASS}
            >
              ほかも直す
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => dispatch({ type: "cancel" })}
              className={BUTTON_CLASS}
            >
              やめる
            </button>
          </div>
        </li>
      )}

      {state.mode === "delete" && (
        <li className={CARD_CLASS}>
          <ShopName name={state.target.shopName} />
          <LogBody log={state.target} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() => run(() => removeLog(state.target.id), "deleted")}
              className={PRIMARY_CLASS}
            >
              削除する
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => dispatch({ type: "cancel" })}
              className={BUTTON_CLASS}
            >
              やめる
            </button>
          </div>
        </li>
      )}
    </ChatScreen>
  );
}
