/**
 * 登録の会話の進み方。何を聞くかの順番は、LLM ではなく、ここのコードが決める。
 * 画面から切り離した処理にして、単体でテストできるようにしている。
 */
import type { Shop } from "@/lib/places";
import type { Taste } from "./schema";

/** いま聞いていること。`pick` は店の候補選び、`confirm` は確認カード。 */
export type Step =
  | "shop"
  | "pick"
  | "dish"
  | "rating"
  | "comment"
  | "confirm"
  | "fix"
  | "done";

/** 入力途中の記録。 */
export type Draft = {
  shop?: Shop;
  dishName?: string;
  rating?: number;
  comment?: string;
  /** 感想から整理した味の特徴。確認カードを出すときに作る。 */
  taste?: Taste;
};

/** 吹き出し1つ分。 */
export type Message = { from: "character" | "user"; text: string };

/** 会話の状態。 */
export type FlowState = {
  step: Step;
  draft: Draft;
  candidates: Shop[];
  messages: Message[];
};

/** 会話で起きる出来事。 */
export type FlowEvent =
  | { type: "text"; text: string }
  | { type: "parsed"; values: Pick<Draft, "dishName" | "rating" | "comment"> }
  | { type: "shopsFound"; shops: Shop[] }
  | { type: "taste"; taste: Taste }
  | { type: "pickShop"; shop: Shop }
  | { type: "retypeShop" }
  | { type: "rating"; rating: number }
  | { type: "fix" }
  | { type: "fixItem"; item: Exclude<keyof Draft, "taste"> }
  | { type: "cancel" }
  | { type: "saved" }
  | { type: "again" }
  | { type: "failed"; message: string };

/** それぞれの段階に入るときの、らーなびちゃんのせりふ。 */
const QUESTIONS: Record<Step, string> = {
  shop: "どこのお店で食べたの? 店名と地名を教えてね。",
  pick: "この中にあるかな? お店を選んでね。",
  dish: "何を食べたの?(料理名)",
  rating: "星はいくつ?",
  comment: "感想を教えて!",
  confirm: "この内容で登録していい?",
  fix: "どこを直す?",
  done: "登録できたよ! 続けて登録する?",
};

/** らーなびちゃんのせりふを作る。 */
const say = (text: string): Message => ({ from: "character", text });
/** ユーザーの発言を作る。 */
const reply = (text: string): Message => ({ from: "user", text });

/** 最初の状態。 */
export const initialState: FlowState = {
  step: "shop",
  draft: {},
  candidates: [],
  messages: [say(QUESTIONS.shop)],
};

/** まだ埋まっていない項目のうち、次に聞くものを返す。全部あれば確認する。 */
function nextStep({ shop, dishName, rating, comment }: Draft): Step {
  if (!shop) return "shop";
  if (!dishName) return "dish";
  if (!rating) return "rating";
  if (!comment) return "comment";
  return "confirm";
}

/** 指定の段階へ進み、ユーザーの発言と、次の質問を会話に足す。 */
function go(
  state: FlowState,
  step: Step,
  userText?: string,
  changes: Partial<FlowState> = {},
): FlowState {
  const added = userText === undefined ? [] : [reply(userText)];
  return {
    ...state,
    ...changes,
    step,
    messages: [...state.messages, ...added, say(QUESTIONS[step])],
  };
}

/** 項目が1つ埋まった後の状態を返す。 */
function answer(state: FlowState, values: Draft, userText: string): FlowState {
  const draft = { ...state.draft, ...values };
  // 料理名や感想が変わったら、味の特徴は作り直す
  if ("dishName" in values || "comment" in values) delete draft.taste;
  return go(state, nextStep(draft), userText, { draft });
}

/**
 * 出来事を受けて、次の状態を返す。
 */
export function registerFlow(state: FlowState, event: FlowEvent): FlowState {
  switch (event.type) {
    case "text": {
      const text = event.text.trim();
      if (!text) return state;
      if (state.step === "dish") {
        return answer(state, { dishName: text }, text);
      }
      if (state.step === "comment") {
        return answer(state, { comment: text }, text);
      }
      // 店の検索語は、発言として残すだけ。結果は shopsFound で受け取る
      return { ...state, messages: [...state.messages, reply(text)] };
    }
    case "parsed":
      // すでに入力された項目は上書きしない。吹き出しは足さず、後の質問を省くだけ
      return { ...state, draft: { ...event.values, ...state.draft } };
    case "taste":
      return { ...state, draft: { ...state.draft, taste: event.taste } };
    case "shopsFound":
      return event.shops.length > 0
        ? go(state, "pick", undefined, { candidates: event.shops })
        : {
            ...state,
            step: "shop",
            messages: [
              ...state.messages,
              say("見つからなかったよ。言い方を変えて、もう一度入力してね。"),
            ],
          };
    case "pickShop":
      // 店名は Google Maps の表示ルールがあるので、帰属表示のない吹き出しには入れない
      return answer(state, { shop: event.shop }, "このお店にする");
    case "retypeShop":
      return go(state, "shop", "この中にはない");
    case "rating":
      return answer(state, { rating: event.rating }, `★${event.rating}`);
    case "fix":
      return go(state, "fix", "直す");
    case "fixItem": {
      // 直す項目だけを空にすると、その項目を聞いた後に、確認カードへ戻る
      const draft = { ...state.draft, [event.item]: undefined };
      if (event.item === "dishName" || event.item === "comment") {
        delete draft.taste;
      }
      return go(state, nextStep(draft), undefined, { draft });
    }
    case "cancel":
      return go(state, "shop", "やめる", { draft: {}, candidates: [] });
    case "saved":
      return go(state, "done");
    case "again":
      return go(state, "shop", "続けて登録する", {
        draft: {},
        candidates: [],
      });
    case "failed":
      return { ...state, messages: [...state.messages, say(event.message)] };
  }
}
