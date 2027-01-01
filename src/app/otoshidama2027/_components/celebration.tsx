/**
 * 挑戦をクリアしたときの、全画面のお祝い。判子、手に入れたアイテム、次へつながる話を見せる。
 * 誰かがクリアすると、map か挑戦の画面を開いている全員の端末で、ほぼ同時に始まる。
 */
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { newestUncelebrated, STAGES } from "@/features/otoshidama2027/story";
import { play } from "./bear-sounds";
import { celebrate, vibrate } from "./effects";
import { PRIMARY_BUTTON } from "./screen";

/** お祝いを見せた挑戦の番号を、この端末に覚えておくための名前。 */
const STORAGE_KEY = "otoshidama2027:celebrated";

/** この端末で見せ終わった番号を読む。読めない場合は、まだ見せていないとみなす。 */
function readCelebrated(): number[] {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]",
    );
    return Array.isArray(value) ? value.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

/** 見せ終わった番号を置き換える。保存できない設定の端末では、あきらめる。 */
function writeCelebrated(numbers: readonly number[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(numbers));
  } catch {
    // 覚えられなくても、お祝いがもう一度出るだけなので、そのまま進める
  }
}

/** 見せ終わったことを記録する。 */
export function markCelebrated(no: number): void {
  writeCelebrated([...new Set([...readCelebrated(), no])]);
}

/** お祝いの画面。`onClose` があれば閉じるボタン、なければ map へのリンクを出す。 */
function Celebration({
  no,
  isHost,
  onClose,
}: {
  no: number;
  isHost: boolean;
  onClose?: () => void;
}) {
  const stage = STAGES.find((item) => item.no === no);

  useEffect(() => {
    vibrate([80, 60, 80, 60, 300]);
    const stop = celebrate(5000);
    if (isHost) play("stamp");
    const timer = setTimeout(() => isHost && play("fanfare"), 700);
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [isHost]);

  if (!stage) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`挑戦${no} クリア`}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-5 overflow-y-auto bg-[#1a0510]/95 px-5 py-6 text-center text-amber-50"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 animate-[oto-flash_0.6s_ease-out_both] bg-white"
      />
      <div
        aria-hidden="true"
        className="oto-rays pointer-events-none fixed aspect-square w-[max(140vw,140vh)] [--ray:rgb(252_211_77/0.4)]"
      />
      <p className="oto-brush relative text-2xl text-amber-200 sm:text-4xl">
        挑戦{no}
      </p>
      <p className="oto-display relative animate-[oto-stamp_0.5s_ease-in_both] rounded-2xl border-8 border-red-500 bg-red-700/90 px-6 py-2 text-5xl text-white shadow-2xl sm:text-8xl">
        突破!!
      </p>
      <div className="oto-in relative mt-2 flex size-36 items-center justify-center rounded-full border-8 border-amber-200 bg-gradient-to-b from-amber-200 to-amber-600 text-7xl shadow-[0_0_70px_20px_rgb(252_211_77/0.7)] [--i:6] sm:size-44 sm:text-8xl">
        <span
          aria-hidden="true"
          className="animate-[oto-bob_1.6s_ease-in-out_infinite]"
        >
          {stage.item.icon}
        </span>
      </div>
      <p className="oto-in relative text-3xl leading-tight [--i:9] sm:text-5xl">
        <span className="oto-gold">「{stage.item.name}」</span>
        <span className="block text-lg font-bold sm:text-2xl">
          を手に入れた!
        </span>
      </p>
      <p className="oto-in relative max-w-xl text-lg leading-relaxed font-bold [--i:13] sm:text-2xl">
        {stage.clearText}
      </p>
      <div className="oto-in relative w-full max-w-xs [--i:17]">
        {onClose ? (
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className={`${PRIMARY_BUTTON} oto-pulse`}
          >
            先へ進む
          </button>
        ) : (
          <Link
            href="/otoshidama2027/map"
            className={`${PRIMARY_BUTTON} oto-pulse`}
          >
            先へ進む
          </Link>
        )}
      </div>
    </div>
  );
}

/** map 用。この端末でまだ祝っていないクリアがあれば、お祝いを始める。 */
export function MapCelebration({
  cleared,
  isHost,
}: {
  cleared: number[];
  isHost: boolean;
}) {
  const [no, setNo] = useState<number | null>(null);
  // 定期的な取り直しで配列が作り直されても、中身が同じなら何もしないように、文字にして比べる
  const key = cleared.join(",");

  useEffect(() => {
    const numbers = key ? key.split(",").map(Number) : [];
    // 進捗リセットの後は、もう一度祝えるように、記録もクリア済みの分だけにそろえる
    const celebrated = readCelebrated().filter((no) => numbers.includes(no));
    writeCelebrated(celebrated);
    const fresh = newestUncelebrated(numbers, celebrated);
    if (fresh === null) return;
    // ふすまが開いてから始める
    const timer = setTimeout(() => {
      writeCelebrated(numbers);
      setNo(fresh);
    }, 700);
    return () => clearTimeout(timer);
  }, [key]);

  return no === null ? null : (
    <Celebration key={no} no={no} isHost={isHost} onClose={() => setNo(null)} />
  );
}

/** 挑戦の画面用。開いている間に、誰かがクリアしたら、お祝いを始める。 */
export function ClearWatcher({
  no,
  cleared,
  isHost,
}: {
  no: number;
  cleared: boolean;
  isHost: boolean;
}) {
  const before = useRef(cleared);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!cleared) {
      before.current = false;
      return;
    }
    if (before.current) return;
    // 自分の結果を見る時間を、少しだけ残す
    const timer = setTimeout(() => {
      before.current = true;
      markCelebrated(no);
      setShown(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [cleared, no]);

  return shown ? <Celebration no={no} isHost={isHost} /> : null;
}
