/**
 * 検索の会話画面。場所・車での所要時間・気分を聞いて、提案を表示する。結果は、画面の中だけに持つ。
 */
"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { preload } from "react-dom";
import {
  CURRENT_LOCATION_LABEL,
  DEFAULT_DRIVE_MINUTES,
  DRIVE_MINUTES,
  type DriveMinutes,
  type Origin,
} from "@/features/ramen/search-area";
import type { Recommendation } from "@/features/ramen/recommend";
import type { Area } from "@/lib/places";
import {
  CharacterBubble,
  ChatScreen,
  UserBubble,
} from "../_components/chat-screen";
import { BACKGROUND_IMAGES, type Mood } from "../_components/images";
import { findAreas, searchRamen } from "./actions";
import { ResultCards } from "./result-cards";

/** 画面の状態。 */
type State =
  | { step: "place"; notice?: string }
  | { step: "area"; query: string; areas: Area[] }
  | { step: "minutes"; origin: Origin }
  | { step: "mood"; origin: Origin; minutes: DriveMinutes }
  | {
      step: "searching" | "error" | "noLogs" | "noCandidates";
      origin: Origin;
      minutes: DriveMinutes;
      mood: string;
    }
  | {
      step: "result";
      origin: Origin;
      minutes: DriveMinutes;
      mood: string;
      result: Extract<Recommendation, { status: "ok" }>;
    };

/** ボタンの見た目。 */
const BUTTON_CLASS =
  "rounded-lg border border-orange-400 px-4 py-2 text-center hover:bg-orange-500 hover:text-slate-950";

/**
 * 場所・所要時間・気分を順に聞いて、2件の提案を表示する。
 */
export function SearchChat() {
  const [state, setState] = useState<State>({ step: "place" });
  const [input, setInput] = useState("");
  const [, startTransition] = useTransition();
  const lastRef = useRef<HTMLLIElement>(null);
  const { step } = state;
  const isInput = step === "place" || step === "mood";
  // 入力が必要になる前の質問(出発地・所要時間)を、順に積み上げて表示するための値
  const origin = "origin" in state ? state.origin : null;
  const minutes = "minutes" in state ? state.minutes : null;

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
  function search(origin: Origin, minutes: DriveMinutes, todayMood: string) {
    setState({ step: "searching", origin, minutes, mood: todayMood });
    startTransition(async () => {
      const result = await searchRamen(origin, minutes, todayMood).catch(
        () => ({ status: "error" }) as const,
      );
      setState(
        result.status === "ok"
          ? {
              step: "result",
              origin,
              minutes,
              mood: todayMood,
              result,
            }
          : { step: result.status, origin, minutes, mood: todayMood },
      );
    });
  }

  /** ブラウザの位置情報で、出発地を現在地にする。許可されない・取れないときは、入力をすすめる。 */
  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setState({
        step: "place",
        notice: "このブラウザでは、現在地を取れないよ。地名を入力してね。",
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        setState({
          step: "minutes",
          origin: {
            label: CURRENT_LOCATION_LABEL,
            latitude: coords.latitude,
            longitude: coords.longitude,
          },
        }),
      () =>
        setState({
          step: "place",
          notice: "現在地を取れなかったよ。地名を入力してね。",
        }),
      // 古い位置を使わないようにし、待ち続けないようにする
      { maximumAge: 60_000, timeout: 10_000 },
    );
  }

  /** 入力された地名から、出発地の候補を探す。 */
  function lookUpArea(query: string) {
    startTransition(async () => {
      const areas = await findAreas(query).catch(() => null);
      if (areas === null) {
        setState({
          step: "place",
          notice: "場所を探せなかったよ。もう一度ためしてね。",
        });
      } else if (areas.length === 0) {
        setState({
          step: "place",
          notice: "その場所が見つからなかったよ。別の言い方でためしてね。",
        });
      } else {
        setState({ step: "area", query, areas });
      }
    });
  }

  /** 入力欄の内容を送る。 */
  function send(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    if (state.step === "place") {
      lookUpArea(text);
    } else if (state.step === "mood") {
      search(state.origin, state.minutes, text);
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
        どのあたりで探す? 現在地を使うか、駅名や地名を入力してね。
      </CharacterBubble>
      {state.step === "place" && (
        <>
          {state.notice && <CharacterBubble>{state.notice}</CharacterBubble>}
          <li>
            <button
              type="button"
              onClick={useCurrentLocation}
              className={BUTTON_CLASS}
            >
              現在地を使う
            </button>
          </li>
        </>
      )}
      {state.step === "area" && (
        <>
          <UserBubble>{state.query}</UserBubble>
          <CharacterBubble>どの場所かな?</CharacterBubble>
          {state.areas.map((area) => (
            <li key={`${area.latitude},${area.longitude}`}>
              <button
                type="button"
                onClick={() =>
                  setState({
                    step: "minutes",
                    origin: {
                      label: area.name,
                      latitude: area.latitude,
                      longitude: area.longitude,
                    },
                  })
                }
                className={`${BUTTON_CLASS} block w-full`}
              >
                {area.name}
                <span className="block text-xs opacity-80">{area.address}</span>
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setState({ step: "place" })}
              className={BUTTON_CLASS}
            >
              入力し直す
            </button>
          </li>
        </>
      )}
      {origin && (
        <>
          <UserBubble>{origin.label}</UserBubble>
          <CharacterBubble>車で、どれくらいまで行ける?</CharacterBubble>
        </>
      )}
      {state.step === "minutes" && (
        <li className="flex flex-wrap gap-2">
          {DRIVE_MINUTES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() =>
                setState({ step: "mood", origin: state.origin, minutes: value })
              }
              className={`${BUTTON_CLASS} ${
                value === DEFAULT_DRIVE_MINUTES ? "bg-orange-500/30" : ""
              }`}
            >
              {value}分まで
            </button>
          ))}
        </li>
      )}
      {minutes && (
        <>
          <UserBubble>{minutes}分まで</UserBubble>
          <CharacterBubble>今日はどんな気分?</CharacterBubble>
        </>
      )}
      {state.step === "mood" && (
        <li>
          <button
            type="button"
            onClick={() => search(state.origin, state.minutes, "")}
            className={BUTTON_CLASS}
          >
            とくになし
          </button>
        </li>
      )}
      {"mood" in state && <UserBubble>{state.mood || "とくになし"}</UserBubble>}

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
      {state.step === "noCandidates" && (
        <>
          <CharacterBubble>
            その範囲には、ラーメン屋さんが見つからなかったよ。時間を長くして、もう一度探してみてね。
          </CharacterBubble>
          <li>
            <button
              type="button"
              onClick={() =>
                setState({ step: "minutes", origin: state.origin })
              }
              className={BUTTON_CLASS}
            >
              時間を選び直す
            </button>
          </li>
        </>
      )}
      {state.step === "error" && (
        <>
          <CharacterBubble>うまく探せなかったよ。</CharacterBubble>
          <li>
            <button
              type="button"
              onClick={() => search(state.origin, state.minutes, state.mood)}
              className={BUTTON_CLASS}
            >
              もう一度ためす
            </button>
          </li>
        </>
      )}
      {state.step === "result" && (
        <>
          <ResultCards result={state.result} />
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
