/**
 * テーブル名を入力して、テーブルを作る、または参加するフォーム。
 */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ActionResult } from "@/features/game/action-result";
import { CARD, ErrorMessage, INPUT, PRIMARY_BUTTON } from "./ui";

/**
 * 「入る」を押すと、同じ名前のテーブルへ参加する(無ければ新しく作る)。成功したら、ゲーム画面へ移る。
 */
export function JoinForm({
  basePath,
  join,
}: {
  /** ゲームのトップのパス(例: `/trifecta`)。 */
  basePath: string;
  /** テーブルに入る Server Action。 */
  join: (name: string) => Promise<ActionResult<{ tableId: string }>>;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await join(name);
      if (!result.ok) {
        setError(result.error);
        setBusy(false);
        return;
      }
      // 画面を移るまで「実行中」のままにして、二重に押されないようにする
      router.push(`${basePath}/t/${result.data.tableId}`);
    } catch {
      setError("通信に失敗しました。もう一度お試しください");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${CARD} mt-10 flex flex-col gap-3 p-5`}>
      <label htmlFor="table-name" className="text-sm font-bold text-tf-muted">
        テーブル名
      </label>
      <input
        id="table-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={30}
        placeholder="例: 金曜の飲み会"
        autoComplete="off"
        className={INPUT}
      />
      <p className="text-xs text-tf-muted">
        同じ名前を入れた人と、同じテーブルになります。
      </p>
      <button
        type="submit"
        disabled={busy || name.trim() === ""}
        className={PRIMARY_BUTTON}
      >
        {busy ? "入っています…" : "入る"}
      </button>
      <ErrorMessage message={error} />
    </form>
  );
}
