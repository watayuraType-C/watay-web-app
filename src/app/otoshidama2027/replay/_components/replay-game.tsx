/**
 * 1人用のゲームを、番号で切り替える。「最初から」で、そのゲームだけを作り直す。
 */
"use client";

import { useState } from "react";
import { SUB_BUTTON } from "../../_components/screen";
import { SoloBearGame } from "./solo-bear-game";
import { SoloChase } from "./solo-chase";
import { SoloPuzzle } from "./solo-puzzle";
import { SoloQuiz } from "./solo-quiz";
import { SoloTimer } from "./solo-timer";

/** 番号に合うゲームを返す。 */
function gameOf(no: number) {
  switch (no) {
    case 1:
    case 3:
      return <SoloPuzzle no={no} />;
    case 2:
      return <SoloBearGame />;
    case 4:
      return <SoloTimer />;
    case 5:
      return <SoloQuiz />;
    default:
      return <SoloChase />;
  }
}

/** ゲームと、「最初から」のボタンを表示する。 */
export function ReplayGame({ no }: { no: number }) {
  const [attempt, setAttempt] = useState(0);

  return (
    <>
      {/* key を変えると中の状態が全部消えるので、前の人の答えや金額が残らない */}
      <div key={attempt} className="flex w-full flex-col items-center gap-4">
        {gameOf(no)}
      </div>
      <button
        type="button"
        onClick={() => setAttempt((value) => value + 1)}
        className={SUB_BUTTON}
      >
        最初から
      </button>
    </>
  );
}
