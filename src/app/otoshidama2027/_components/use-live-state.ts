/**
 * 状態を短い間隔で取り直す、画面共通の仕組み。全員の動きをすぐ出したい挑戦で使う。
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** 状態を取り直す間隔(ミリ秒)。 */
const POLL_MS = 500;

/**
 * `url` の状態を取り直し続け、サーバーの今の時刻も返す。
 * 端末の時計はずれていることがあるので、サーバーの時刻との差を測って使う。
 */
export function useLiveState<T extends { serverNow: number }>(
  url: string,
  initial: T,
) {
  const [state, setState] = useState(initial);
  const [now, setNow] = useState(initial.serverNow);
  const offset = useRef<number | null>(null);
  /** 差を測ったときの往復時間。短いほど正確なので、一番短いときの差を残す。 */
  const bestTrip = useRef(Infinity);

  const reload = useCallback(async () => {
    const sent = performance.now();
    const response = await fetch(url, { cache: "no-store" }).catch(() => null);
    if (!response?.ok) return;
    const next: T = await response.json();
    const received = performance.now();
    if (received - sent <= bestTrip.current) {
      bestTrip.current = received - sent;
      offset.current = next.serverNow - (sent + received) / 2;
    }
    setState(next);
  }, [url]);

  useEffect(() => {
    const poll = setInterval(() => void reload(), POLL_MS);
    const clock = setInterval(() => {
      if (offset.current !== null) setNow(performance.now() + offset.current);
    }, 50);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [reload]);

  /** `performance.now()` と同じ基準の時刻を、サーバーの時刻にする。 */
  const toServer = useCallback(
    (time: number) => time + (offset.current ?? 0),
    [],
  );
  return { state, now, reload, toServer };
}
