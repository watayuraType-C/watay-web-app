/**
 * 挑戦2(クマから取り返せ)の画面。参加者は長押しで取り返し、主催者の画面(テレビ)は全員の様子と音を出す。
 */
"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  amountFor,
  BEAR_LEVELS,
  type BearLevel,
  type BearPhase,
  type BearState,
  DEFAULT_BEAR_LEVEL,
  GOAL_YEN,
  isRoundOver,
  phaseAt,
} from "@/features/otoshidama2027/bear";
import { SEATS, type Seat } from "@/features/otoshidama2027/timer";
import {
  beginBearHold,
  endBearHold,
  restartBear,
  startBearRoundAction,
} from "../actions";
import { BearScene, Shout } from "./bear-scene";
import { enableSound, play } from "./bear-sounds";
import { burst, celebrate, vibrate } from "./effects";
import { LevelPicker } from "./level-picker";
import { PRIMARY_BUTTON, SUB_BUTTON } from "./screen";
import { useLiveState } from "./use-live-state";

/** 金額を「1,200円」の形にする。 */
const yen = (value: number) => `${value.toLocaleString("ja-JP")}円`;

/** 粘った時間に応じた掛け声。長いほど、もう少し欲張りたくなる言葉にする。 */
function cheer(heldMs: number): string {
  if (heldMs >= 9000) return "神の領域!!";
  if (heldMs >= 6000) return "ヤバい! まだ行くのか!?";
  if (heldMs >= 4000) return "いいぞ! ドキドキ…";
  return "そーっと、そーっと…";
}

/** 参加者の長押しボタン。起きる前に離せば、その分を持ち帰れる。 */
function HoldButton({
  seat,
  state,
  now,
  toServer,
  reload,
}: ReturnType<typeof useLiveState<BearState>> & { seat: Seat }) {
  /** 押している回と、押し始めた時刻(回の開始からのミリ秒)。 */
  const [hold, setHold] = useState<{ roundId: number; pressMs: number } | null>(
    null,
  );
  /** この端末で結果が出た回。サーバーに届く前でも、すぐ表示する。 */
  const [result, setResult] = useState<{
    roundId: number;
    amount: number;
    caught: boolean;
  } | null>(null);
  const holdRef = useRef(hold);
  const { round, takes } = state;

  /** 指を離した(または、クマが起きた)ときに、結果を送る。 */
  const release = useCallback(
    async (releaseMs: number) => {
      const current = holdRef.current;
      if (!current || !round || current.roundId !== round.id) return;
      holdRef.current = null;
      setHold(null);
      const caught = releaseMs >= round.wakeMs;
      const amount = caught
        ? 0
        : amountFor(releaseMs - Math.max(current.pressMs, 0), round.level);
      setResult({ roundId: current.roundId, amount, caught });
      if (amount > 0) {
        vibrate([40, 30, 40]);
        // 金額が大きいほど、たくさんの小判が飛び出す
        burst(window.innerWidth / 2, window.innerHeight * 0.7, {
          count: 30 + Math.min(amount / 25, 150),
          power: 700,
          kind: "coin",
        });
      } else {
        vibrate(caught ? [500, 100, 500] : [60]);
      }
      await endBearHold(current.roundId, current.pressMs, releaseMs);
      await reload();
    },
    [round, reload],
  );

  // 起きた瞬間に押していたら、捕まる
  useEffect(() => {
    if (hold && round && now >= round.startAt + round.wakeMs) {
      void release(round.wakeMs);
    }
  }, [hold, round, now, release]);

  // 押している間は、鼓動のように震わせて、緊張感を出す
  const isHolding = hold !== null;
  useEffect(() => {
    if (!isHolding) return;
    const timer = setInterval(() => vibrate([25, 90, 25]), 700);
    return () => clearInterval(timer);
  }, [isHolding]);

  if (!round || isRoundOver(round, now)) {
    return (
      <p className="oto-panel px-6 py-4 font-bold">
        {round ? "クマがまた寝るのを待とう…" : "テレビのスタートの合図を待とう"}
      </p>
    );
  }
  const take = takes.find((item) => item.seat === seat);
  const shown = result?.roundId === round.id ? result : take;
  if (shown && shown.amount !== null) {
    const { amount, caught } = shown;
    return (
      <p
        role="status"
        className={`w-full oto-display animate-[bear-pop_0.35s_ease-out] rounded-3xl border-4 py-6 text-4xl ${
          amount > 0
            ? "border-amber-200 bg-gradient-to-b from-amber-100 to-amber-400 text-red-800 shadow-[0_0_40px_10px_rgb(252_211_77/0.6)]"
            : "border-zinc-500 bg-zinc-900 text-zinc-200"
        }`}
      >
        {caught ? (
          <>
            😱 捕まった!
            <span className="block text-xl">全額うばわれた…</span>
          </>
        ) : amount > 0 ? (
          `💰 ${yen(amount)} ゲット!`
        ) : (
          <>
            0円…
            <span className="block text-base">もっと長く押そう</span>
          </>
        )}
      </p>
    );
  }

  const holding = hold?.roundId === round.id;
  const elapsed = now - round.startAt;
  // 別の端末で押した記録や、画面を開き直した場合は、この回はもう押せない
  if (take && !holding) return <p className="font-bold">この回はおわり</p>;

  const heldMs = holding ? elapsed - Math.max(hold.pressMs, 0) : 0;
  const earned = amountFor(heldMs, round.level);
  const down = (time: number) => {
    const next = { roundId: round.id, pressMs: toServer(time) - round.startAt };
    holdRef.current = next;
    setHold(next);
    void beginBearHold(round.id);
  };
  const up = (time: number) => void release(toServer(time) - round.startAt);

  return (
    <>
      {/* 押している間は、画面のふちを赤くして、緊張感を出す */}
      {holding && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 animate-pulse shadow-[inset_0_0_80px_30px_rgba(239,68,68,0.85)]"
        />
      )}
      <p
        className={`font-mono font-black text-amber-300 tabular-nums drop-shadow-lg ${
          holding ? "text-5xl" : "text-4xl"
        }`}
      >
        {yen(earned)}
      </p>
      <p
        key={cheer(heldMs)}
        className="oto-display h-7 animate-[bear-pop_0.3s_ease-out] text-lg"
      >
        {holding ? cheer(heldMs) : elapsed < 0 ? "準備…" : "今だ、押せ!"}
      </p>
      <button
        type="button"
        disabled={elapsed < 0}
        onPointerDown={(event) => {
          // 指が少しずれても、離したことにならないようにする
          event.currentTarget.setPointerCapture(event.pointerId);
          down(event.timeStamp);
        }}
        onPointerUp={(event) => up(event.timeStamp)}
        onPointerCancel={(event) => up(event.timeStamp)}
        // 長押しで、コピーなどのメニューが出ないようにする
        onContextMenu={(event) => event.preventDefault()}
        className={`relative z-50 size-40 touch-none rounded-full oto-display border-8 text-lg transition-transform select-none [-webkit-touch-callout:none] disabled:opacity-50 ${
          holding
            ? "scale-95 border-red-300 bg-gradient-to-b from-red-500 to-red-800 text-white shadow-[0_0_50px_18px_rgb(239_68_68/0.8)]"
            : "border-amber-100 bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-500 text-red-950 shadow-[0_0_40px_10px_rgb(252_211_77/0.5)]"
        }`}
      >
        {holding ? "離すと持ち帰る" : "長押しで取り返す"}
      </button>
    </>
  );
}

/** 主催者の画面の、3人の様子。 */
function SeatList({ state, over }: { state: BearState; over: boolean }) {
  return (
    <ul className="grid w-full grid-cols-3 gap-2 lg:grid-cols-1">
      {SEATS.map((seat) => {
        const take = state.takes.find((item) => item.seat === seat);
        let text = "待機中";
        let color = "border-white/15 bg-black/40";
        if (take?.amount === null && !over) {
          text = "粘り中!";
          color = "border-red-300 bg-red-600 animate-pulse";
        } else if (take?.amount) {
          text = `+${yen(take.amount)}`;
          color = "border-amber-200 bg-amber-300 text-red-950";
        } else if (take?.amount === 0 && !take.caught) {
          text = "0円";
        } else if (take) {
          text = "捕まった";
          color = "border-zinc-600 bg-zinc-900 text-zinc-300";
        }
        return (
          <li
            key={seat}
            className={`rounded-2xl border-2 px-2 py-2 lg:flex lg:items-center lg:justify-between lg:px-4 ${color}`}
          >
            <span className="block text-sm font-bold">{seat}</span>
            <span className="text-xl font-black">{text}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** 目標に届いたあとの演出。喜んだ直後に、クマが起きて持ち逃げする。 */
function Finale({ isHost }: { isHost: boolean }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (isHost) play("fanfare");
    vibrate([80, 60, 80, 60, 200]);
    const stop = celebrate(3600);
    const timers = [
      setTimeout(() => {
        vibrate([500]);
        setStep(1);
        if (isHost) play("wake");
      }, 4000),
      setTimeout(() => {
        setStep(2);
        if (isHost) play("bike");
      }, 6500),
      setTimeout(() => setStep(3), 10500),
    ];
    return () => {
      stop();
      timers.forEach(clearTimeout);
    };
  }, [isHost]);

  return (
    <div className="flex w-full max-w-4xl flex-col items-center gap-5">
      <BearScene
        scene={step === 0 ? "sleeping" : step === 1 ? "awake" : "escape"}
      >
        {step === 0 && <Shout>取り返した!!</Shout>}
        {step === 1 && (
          <div className="mt-auto pb-2">
            <Shout>それは俺のだ!!</Shout>
          </div>
        )}
      </BearScene>
      {step >= 2 && (
        <p className="oto-display animate-[bear-pop_0.5s_ease-out] text-3xl sm:text-4xl">
          やつは逃げた…
          <span className="block text-amber-300">
            ん? 何か落としていったぞ!
          </span>
        </p>
      )}
      {step === 3 && (
        <>
          <Link
            href="/otoshidama2027/map"
            className={`${PRIMARY_BUTTON} oto-pulse`}
          >
            拾って追いかける
          </Link>
          {isHost && (
            <button
              type="button"
              onClick={() => void restartBear()}
              className={SUB_BUTTON}
            >
              もう一度遊ぶ(0円に戻す)
            </button>
          )}
        </>
      )}
    </div>
  );
}

/** 挑戦2の画面全体。`seat` が無い人(主催者)は、テレビに映す画面になる。 */
export function BearGame({
  initial,
  seat,
  isHost,
}: {
  initial: BearState;
  seat: Seat | null;
  isHost: boolean;
}) {
  const bear = useLiveState("/api/otoshidama2027/bear", initial);
  const { state, now, reload } = bear;
  const { round, total } = state;
  /** 次の回の難易度。主催者が、遊んでいる途中でも変えられる。 */
  const [level, setLevel] = useState<BearLevel>(
    round?.level ?? DEFAULT_BEAR_LEVEL,
  );
  const phase: BearPhase = round ? phaseAt(round, now) : "sleeping";
  const over = isRoundOver(round, now);
  const count =
    round && phase === "countdown"
      ? Math.ceil((round.startAt - now) / 1000)
      : null;
  // 目標に届いた瞬間に成功。起きるのを待つと、その間に捕まって、奪われてしまうため
  const finished = total >= GOAL_YEN;
  const robbed = state.takes.some(({ caught }) => caught);
  // 2回目からは、主催者がスタートを押さなくても、クマがまた寝て、次の回が始まる
  const needsNext = isHost && round !== null && over && !finished;
  const playing = round !== null && !over;

  // 音は、テレビにつないだ主催者の画面だけで鳴らす
  useEffect(() => {
    if (!isHost || !playing) return;
    if (phase === "countdown") play("count");
    else if (phase === "peeking") play("peek");
    else if (phase === "awake") play("wake");
    else {
      play("snore");
      const timer = setInterval(() => play("snore"), 2200);
      return () => clearInterval(timer);
    }
  }, [isHost, playing, phase, count]);

  useEffect(() => {
    if (!needsNext) return;
    const next = () =>
      startBearRoundAction(level)
        .then(reload)
        .catch(() => {});
    void next();
    // 通信に失敗しても止まらないように、次の回が始まるまで、くり返し頼む
    const timer = setInterval(next, 1500);
    return () => clearInterval(timer);
  }, [needsNext, reload, level]);

  // ブラウザは、画面を押すまで音を出せない。開き直した後も、どこかを押せば鳴るようにする
  useEffect(() => {
    if (!isHost) return;
    window.addEventListener("pointerdown", enableSound);
    return () => window.removeEventListener("pointerdown", enableSound);
  }, [isHost]);

  const previousTotal = useRef(total);
  useEffect(() => {
    if (isHost && total > previousTotal.current) {
      play("coin");
      burst(window.innerWidth * 0.8, window.innerHeight * 0.3, {
        count: 60,
        kind: "coin",
      });
    }
    previousTotal.current = total;
  }, [isHost, total]);

  if (finished) return <Finale isHost={isHost} />;

  const meter = (
    <div className="oto-panel w-full px-4 py-2">
      <p className="text-sm font-bold text-amber-100">取り返した金額</p>
      <p className="oto-display text-3xl text-amber-300 tabular-nums">
        {/* 増えるたびに、数字を弾ませる */}
        <span
          key={total}
          className="inline-block animate-[bear-pop_0.5s_ease-out]"
        >
          {yen(total)}
        </span>
        <span className="text-base text-amber-100"> / {yen(GOAL_YEN)}</span>
      </p>
      {/* 端末ごとに色が変わらないように、バーは自分で描く */}
      <div
        role="progressbar"
        aria-label="取り返した金額"
        aria-valuenow={Math.min(total, GOAL_YEN)}
        aria-valuemax={GOAL_YEN}
        className="mt-2 h-4 overflow-hidden rounded-full bg-white/15"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-200 transition-[width] duration-700"
          style={{ width: `${Math.min((total / GOAL_YEN) * 100, 100)}%` }}
        />
      </div>
    </div>
  );

  const stage = (
    <BearScene scene={phase}>
      {count !== null && <Shout key={count}>{count}</Shout>}
      {playing && phase === "awake" && (
        <div className="mt-auto pb-2">
          <Shout key={String(robbed)}>
            {robbed ? "全額うばわれた!!" : "起きた!!"}
          </Shout>
        </div>
      )}
    </BearScene>
  );

  // 参加者のスマホは、縦に並べる
  if (seat) {
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-2">
        {meter}
        {stage}
        <HoldButton {...bear} seat={seat} />
      </div>
    );
  }

  // 主催者の画面はテレビに映すので、広い画面では、舞台の横に情報を置く
  return (
    <div className="grid w-full max-w-6xl items-start gap-4 lg:grid-cols-[2fr_1fr]">
      {stage}
      <div className="flex flex-col items-center gap-3">
        {meter}
        <SeatList state={state} over={phase === "awake"} />
        {/* 押すのは最初の1回だけ。その後は、自動で次の回が始まる */}
        {!round && (
          <button
            type="button"
            onClick={async () => {
              enableSound();
              await startBearRoundAction(level);
              await reload();
            }}
            className={`${PRIMARY_BUTTON} oto-pulse`}
          >
            スタート
          </button>
        )}
        <div className="flex flex-col items-center gap-1">
          <p className="text-sm">
            {round ? "次の回の難易度" : "難易度(貯まる速さ)"}
          </p>
          <LevelPicker levels={BEAR_LEVELS} value={level} onChange={setLevel} />
        </div>
        <p className="text-sm">
          クマが起きる前に指を離せ。
          <span className="block">
            起きたときに押していたら、
            <b className="text-amber-300">チームの全額</b>をうばわれる!
          </span>
        </p>
      </div>
    </div>
  );
}
