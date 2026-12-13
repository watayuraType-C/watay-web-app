/**
 * 検索の会話画面。場所と気分を聞いて、提案を表示する。結果は、画面の中だけに持つ。
 */
"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { preload } from "react-dom";
import type { GroundedAnswer } from "@/lib/gemini";
import {
  CharacterBubble,
  ChatScreen,
  UserBubble,
} from "../_components/chat-screen";
import { BACKGROUND_IMAGES, type Mood } from "../_components/images";
import { searchRamen } from "./actions";

/** 画面の状態。 */
type State =
  | { step: "place" }
  | { step: "mood"; place: string }
  | { step: "searching" | "error" | "noLogs"; place: string; mood: string }
  | { step: "result"; place: string; mood: string; answer: GroundedAnswer };

/** ボタンの見た目。 */
const BUTTON_CLASS =
  "rounded-lg border border-orange-400 px-4 py-2 text-center hover:bg-orange-500 hover:text-slate-950";

/**
 * 提案の回答と、参照元、Google の検索候補を表示する。
 * 回答は、Gemini API の規約により、書き換えたり、間に別の内容を挟んだりしない。
 */
function Answer({ answer }: { answer: GroundedAnswer }) {
  return (
    <>
      <CharacterBubble>
        <span className="whitespace-pre-wrap">{answer.text}</span>
      </CharacterBubble>
      <li className="flex flex-col gap-2 text-sm">
        <p className="font-bold">参照元</p>
        <ul className="flex flex-wrap gap-x-3 gap-y-1">
          {answer.sources.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                {source.title}
              </a>
            </li>
          ))}
        </ul>
        {answer.suggestions.map((html, index) => (
          <iframe
            key={index}
            title="Google の検索候補"
            // 外部の HTML なので、スクリプトは動かさず、リンクを新しいタブで開くことだけを許す
            sandbox="allow-popups allow-popups-to-escape-sandbox"
            srcDoc={`<base target="_blank">${html}`}
            className="h-16 w-full shrink-0 rounded-lg border-0"
          />
        ))}
      </li>
    </>
  );
}

/**
 * 場所と気分を順に聞いて、2件の提案を表示する。
 */
export function SearchChat() {
  const [state, setState] = useState<State>({ step: "place" });
  const [input, setInput] = useState("");
  const [, startTransition] = useTransition();
  const lastRef = useRef<HTMLLIElement>(null);
  const { step } = state;
  const isInput = step === "place" || step === "mood";

  // 表情が切り替わるときに待たせないように、背景を先に読み込む
  Object.values(BACKGROUND_IMAGES).forEach((src) =>
    preload(src, { as: "image" }),
  );

  // 提案は長いので、回答が出たときは、回答の先頭が見えるようにする
  useEffect(() => {
    lastRef.current?.scrollIntoView({ block: "start" });
  }, [step]);

  let mood: Mood = "waiting";
  if (step === "searching") mood = "thinking";
  else if (step === "result") mood = "suggesting";

  /** 検索して、結果を表示する。 */
  function search(place: string, todayMood: string) {
    setState({ step: "searching", place, mood: todayMood });
    startTransition(async () => {
      const result = await searchRamen(place, todayMood).catch(
        () => ({ status: "error" }) as const,
      );
      setState(
        result.status === "ok"
          ? { step: "result", place, mood: todayMood, answer: result.answer }
          : { step: result.status, place, mood: todayMood },
      );
    });
  }

  /** 入力欄の内容を送る。 */
  function send(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    if (state.step === "place") {
      setState({ step: "mood", place: text });
    } else if (state.step === "mood") {
      search(state.place, text);
    }
  }

  return (
    <ChatScreen
      title="探す"
      mood={mood}
      footer={
        <form onSubmit={send} className="flex gap-2">
          <input
            type="text"
            aria-label="メッセージ"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={!isInput}
            maxLength={step === "mood" ? 200 : 100}
            placeholder={
              step === "place"
                ? "例: 渋谷駅"
                : step === "mood"
                  ? "例: がっつり食べたい"
                  : ""
            }
            className="flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2"
          />
          <button
            type="submit"
            disabled={!isInput}
            className="rounded-lg bg-orange-500 px-4 py-2 font-bold text-slate-950 disabled:opacity-50"
          >
            送信
          </button>
        </form>
      }
    >
      <CharacterBubble>
        どのあたりで探す? 駅名や地名を教えてね。
      </CharacterBubble>
      {state.step !== "place" && (
        <>
          <UserBubble>{state.place}</UserBubble>
          <CharacterBubble>今日はどんな気分?</CharacterBubble>
        </>
      )}
      {state.step === "mood" && (
        <li>
          <button
            type="button"
            onClick={() => search(state.place, "")}
            className={BUTTON_CLASS}
          >
            とくになし
          </button>
        </li>
      )}
      {"mood" in state && (
        <UserBubble>{state.mood || "とくになし"}</UserBubble>
      )}

      <li ref={lastRef} />

      {step === "searching" && (
        <CharacterBubble>
          あなたの好みに合うお店を探しているよ。少し時間がかかるよ…
        </CharacterBubble>
      )}
      {state.step === "noLogs" && (
        <>
          <CharacterBubble>
            まだ記録がないから、好みがわからないんだ。先に食べたラーメンを登録してね。
          </CharacterBubble>
          <li>
            <Link href="/ramen-concierge/register" className={BUTTON_CLASS}>
              登録する
            </Link>
          </li>
        </>
      )}
      {state.step === "error" && (
        <>
          <CharacterBubble>うまく探せなかったよ。</CharacterBubble>
          <li>
            <button
              type="button"
              onClick={() => search(state.place, state.mood)}
              className={BUTTON_CLASS}
            >
              もう一度ためす
            </button>
          </li>
        </>
      )}
      {state.step === "result" && (
        <>
          <Answer answer={state.answer} />
          <CharacterBubble>
            閉店や営業時間の変更もあるから、行く前に参照元で確認してね。
          </CharacterBubble>
          <li>
            <button
              type="button"
              onClick={() => setState({ step: "place" })}
              className={BUTTON_CLASS}
            >
              別の場所で探す
            </button>
          </li>
        </>
      )}
    </ChatScreen>
  );
}
