/**
 * 記録の管理の、修正と削除の進み方。絞り込みも含めて、画面から切り離してテストできるようにする。
 */
import type { Taste } from "./schema";

/** 画面に表示する記録1件。 */
export type LogView = {
  id: string;
  /** 店名。保存していないので毎回取得する。取得できなければ null。 */
  shopName: string | null;
  dishName: string;
  rating: number;
  comment: string;
  taste: Taste;
  /** 表示用の登録日。 */
  createdDate: string;
};

/** 後から直せる項目。 */
export type EditItem = "dishName" | "rating" | "comment";

/** 修正中の内容。`taste` が無いのは、作り直しが必要な状態。 */
export type EditDraft = Pick<LogView, EditItem> & { taste?: Taste };

/** 画面の状態。`menu` は直す項目選び、`confirm` は変更の確認。 */
export type LogsState =
  | { mode: "list"; notice?: "saved" | "deleted" }
  | { mode: "delete"; target: LogView; error?: boolean }
  | {
      mode: "menu" | EditItem | "confirm";
      target: LogView;
      draft: EditDraft;
      error?: boolean;
    };

/** 画面で起きる出来事。 */
export type LogsEvent =
  | { type: "edit"; target: LogView }
  | { type: "delete"; target: LogView }
  | { type: "pickItem"; item: EditItem }
  | { type: "text"; text: string }
  | { type: "rating"; rating: number }
  | { type: "taste"; taste: Taste }
  | { type: "editMore" }
  | { type: "cancel" }
  | { type: "saved" }
  | { type: "deleted" }
  | { type: "failed" };

/** 直した内容を反映して、確認へ進む。 */
function apply(state: LogsState, values: Partial<EditDraft>): LogsState {
  if (!("draft" in state)) return state;
  const { target } = state;
  const draft = { ...state.draft, ...values };
  // 味の特徴は料理名と感想から作るので、どちらかが元と違えば作り直す
  const unchanged =
    draft.dishName === target.dishName && draft.comment === target.comment;
  if (unchanged) {
    draft.taste = target.taste;
  } else if ("dishName" in values || "comment" in values) {
    delete draft.taste;
  }
  return { mode: "confirm", target, draft };
}

/**
 * 出来事を受けて、次の状態を返す。
 */
export function logsFlow(state: LogsState, event: LogsEvent): LogsState {
  switch (event.type) {
    case "edit": {
      const { dishName, rating, comment, taste } = event.target;
      return {
        mode: "menu",
        target: event.target,
        draft: { dishName, rating, comment, taste },
      };
    }
    case "delete":
      return { mode: "delete", target: event.target };
    case "pickItem":
      return "draft" in state ? { ...state, mode: event.item } : state;
    case "text": {
      const text = event.text.trim();
      if (!text) return state;
      if (state.mode === "dishName") return apply(state, { dishName: text });
      if (state.mode === "comment") return apply(state, { comment: text });
      return state;
    }
    case "rating":
      return apply(state, { rating: event.rating });
    case "taste":
      return "draft" in state
        ? { ...state, draft: { ...state.draft, taste: event.taste } }
        : state;
    case "editMore":
      return "draft" in state ? { ...state, mode: "menu" } : state;
    case "cancel":
      return { mode: "list" };
    case "saved":
      return { mode: "list", notice: "saved" };
    case "deleted":
      return { mode: "list", notice: "deleted" };
    case "failed":
      return state.mode === "list" ? state : { ...state, error: true };
  }
}

/** 全角と半角、大文字と小文字の違いを無視して比べられる形にする。 */
const normalize = (text: string) => text.normalize("NFKC").toLowerCase();

/**
 * 店名か料理名に、入力した文字を含む記録だけを返す。
 * 店名は Google Maps の内容なので、LLM には渡さず、ここで文字の一致で調べる。
 */
export function filterLogs(logs: LogView[], query: string): LogView[] {
  const word = normalize(query.trim());
  if (!word) return logs;
  return logs.filter(({ shopName, dishName }) =>
    [shopName ?? "", dishName].some((text) => normalize(text).includes(word)),
  );
}
