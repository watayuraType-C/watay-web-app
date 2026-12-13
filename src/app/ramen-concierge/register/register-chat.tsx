/**
 * 登録の会話画面。進み方は register-flow.ts に任せて、表示と、サーバーの呼び出しを行う。
 */
"use client";

import { useEffect, useReducer, useRef, useState, useTransition } from "react";
import { preload } from "react-dom";
import {
  initialState,
  registerFlow,
  type Step,
} from "@/features/ramen/register-flow";
import { EMPTY_TASTE } from "@/features/ramen/schema";
import {
  CharacterBubble,
  ChatScreen,
  GoogleMapsAttribution,
  UserBubble,
} from "../_components/chat-screen";
import { BACKGROUND_IMAGES, type Mood } from "../_components/images";
import { analyzeTaste, findShops, saveLog } from "./actions";
import { TasteSummary } from "./taste-summary";

/** 文字で入力する段階と、入力欄の案内・文字数の上限(schema.ts と合わせる)。 */
const TEXT_INPUTS: Partial<
  Record<Step, { placeholder: string; maxLength: number }>
> = {
  shop: { placeholder: "例: 店名 渋谷(料理や感想も書けるよ)", maxLength: 500 },
  dish: { placeholder: "例: 味噌ラーメン 味玉", maxLength: 100 },
  comment: { placeholder: "例: 濃いめで、麺がもちもち", maxLength: 2000 },
};

/** 選択肢のボタンの見た目。 */
const CHOICE_CLASS =
  "rounded-lg border border-orange-400 px-4 py-2 hover:bg-orange-500 hover:text-slate-950 disabled:opacity-50";

/**
 * 店、料理名、星、感想を順に聞き、確認カードで承認されたら保存する。
 */
export function RegisterChat() {
  const [state, dispatch] = useReducer(registerFlow, initialState);
  const [isPending, startTransition] = useTransition();
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLLIElement>(null);
  const { step, draft, candidates, messages } = state;
  const textInput = TEXT_INPUTS[step];

  // 表情が切り替わるときに待たせないように、背景を先に読み込む
  Object.values(BACKGROUND_IMAGES).forEach((src) =>
    preload(src, { as: "image" }),
  );

  // 吹き出しや選択肢が増えたら、一番下が見えるようにする
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, isPending]);

  // 確認カードを出すときに、感想から味の特徴を整理する(直した後は作り直す)
  const { dishName, comment, taste } = draft;
  useEffect(() => {
    if (step !== "confirm" || taste || !dishName || !comment) return;
    startTransition(async () => {
      // 通信に失敗しても、登録は続けられるようにする
      const result = await analyzeTaste(dishName, comment).catch(
        () => EMPTY_TASTE,
      );
      dispatch({ type: "taste", taste: result });
    });
  }, [step, dishName, comment, taste]);

  let mood: Mood = "waiting";
  if (isPending) mood = "thinking";
  else if (step === "pick" || step === "confirm") mood = "suggesting";
  else if (step === "done") mood = "happy";

  /** 入力欄の内容を送る。店の段階では、続けて候補を検索する。 */
  function send(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    dispatch({ type: "text", text });
    setInput("");

    if (step === "shop") {
      startTransition(async () => {
        const result = await findShops(text);
        if (result.ok) dispatch({ type: "parsed", values: result.values });
        dispatch(
          result.ok
            ? { type: "shopsFound", shops: result.shops }
            : {
                type: "failed",
                message: "お店を検索できなかったよ。少し待って、もう一度入力してね。",
              },
        );
      });
    }
  }

  /** 確認カードの内容を保存する。 */
  function save() {
    const { shop, rating } = draft;
    if (!shop || !dishName || !rating || !comment || !taste) return;
    startTransition(async () => {
      const result = await saveLog({
        placeId: shop.placeId,
        dishName,
        rating,
        comment,
        taste,
      });
      dispatch(
        result.ok
          ? { type: "saved" }
          : {
              type: "failed",
              message: "保存できなかったよ。もう一度「登録する」を押してね。",
            },
      );
    });
  }

  return (
    <ChatScreen
      title="登録"
      mood={mood}
      footer={
        <form onSubmit={send} className="flex gap-2">
          <input
            type="text"
            aria-label="メッセージ"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={!textInput || isPending}
            maxLength={textInput?.maxLength}
            placeholder={textInput?.placeholder ?? "上のボタンから選んでね"}
            className="flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2"
          />
          <button
            type="submit"
            disabled={!textInput || isPending}
            className="rounded-lg bg-orange-500 px-4 py-2 font-bold text-slate-950 disabled:opacity-50"
          >
            送信
          </button>
        </form>
      }
    >
      {messages.map((message, index) =>
        message.from === "character" ? (
          <CharacterBubble key={index}>{message.text}</CharacterBubble>
        ) : (
          <UserBubble key={index}>{message.text}</UserBubble>
        ),
      )}

      {isPending && <CharacterBubble>ちょっと待ってね…</CharacterBubble>}

      {step === "pick" && !isPending && (
        <li className="flex flex-col gap-2">
          {candidates.map((shop) => (
            <button
              key={shop.placeId}
              type="button"
              onClick={() => dispatch({ type: "pickShop", shop })}
              className={`${CHOICE_CLASS} text-left`}
            >
              <span className="block font-bold">{shop.name}</span>
              <span className="block text-sm">{shop.address}</span>
            </button>
          ))}
          <GoogleMapsAttribution />
          <button
            type="button"
            onClick={() => dispatch({ type: "retypeShop" })}
            className={CHOICE_CLASS}
          >
            この中にはない
          </button>
        </li>
      )}

      {step === "rating" && (
        <li className="flex gap-2">
          {[1, 2, 3, 4, 5].map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() => dispatch({ type: "rating", rating })}
              className={CHOICE_CLASS}
            >
              ★{rating}
            </button>
          ))}
        </li>
      )}

      {step === "confirm" && draft.shop && (
        <li className="flex flex-col gap-3 rounded-xl bg-white p-4 text-slate-900">
          <dl className="grid grid-cols-[5rem_1fr] gap-y-2">
            <dt className="font-bold">お店</dt>
            <dd>
              {draft.shop.name}
              <span className="block text-sm">{draft.shop.address}</span>
              <GoogleMapsAttribution onLight />
            </dd>
            <dt className="font-bold">料理名</dt>
            <dd className="break-all">{draft.dishName}</dd>
            <dt className="font-bold">星</dt>
            <dd>★{draft.rating}</dd>
            <dt className="font-bold">感想</dt>
            <dd className="break-all">{draft.comment}</dd>
            <dt className="font-bold">味の特徴</dt>
            <dd>
              {taste ? <TasteSummary taste={taste} /> : "整理しているよ…"}
            </dd>
          </dl>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={isPending || !taste}
              className="rounded-lg bg-orange-500 px-4 py-2 font-bold disabled:opacity-50"
            >
              登録する
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "fix" })}
              disabled={isPending}
              className="rounded-lg border border-slate-400 px-4 py-2 disabled:opacity-50"
            >
              直す
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "cancel" })}
              disabled={isPending}
              className="rounded-lg border border-slate-400 px-4 py-2 disabled:opacity-50"
            >
              やめる
            </button>
          </div>
        </li>
      )}

      {step === "fix" && (
        <li className="flex gap-2">
          {(
            [
              ["shop", "お店"],
              ["dishName", "料理名"],
              ["rating", "星"],
              ["comment", "感想"],
            ] as const
          ).map(([item, label]) => (
            <button
              key={item}
              type="button"
              onClick={() => dispatch({ type: "fixItem", item })}
              className={CHOICE_CLASS}
            >
              {label}
            </button>
          ))}
        </li>
      )}

      {step === "done" && (
        <li>
          <button
            type="button"
            onClick={() => dispatch({ type: "again" })}
            className={CHOICE_CLASS}
          >
            続けて登録する
          </button>
        </li>
      )}

      <li ref={endRef} />
    </ChatScreen>
  );
}
