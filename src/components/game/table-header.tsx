/**
 * ゲーム画面の上部。テーブル名、管理者、オンライン人数(入力中は、済んだ人数も)を1行で表示し、開くとメンバー一覧と管理者の変更ができる。
 * 管理者がオフラインでも、他のメンバーが自分に管理者を変更して、進められるようにする。
 */
"use client";

import { useState } from "react";
import type { ActionResult } from "@/features/game/action-result";
import type { MemberView } from "@/features/game/members";
import { ErrorMessage } from "./ui";
import { useAction } from "./use-action";

/**
 * 参加リンクを、ほかの人に送るボタン。スマホでは共有メニュー(LINE などに送れる)を開き、
 * 使えない環境では、リンクをコピーして知らせる。
 */
function InviteButton({
  joinPath,
  gameName,
}: {
  joinPath: string;
  gameName: string;
}) {
  const [notice, setNotice] = useState<string | null>(null);

  async function share() {
    // 公開URLは、いま開いているサイトの origin から作る(環境変数に頼らない)
    const url = `${window.location.origin}${joinPath}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${gameName} に参加する`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNotice("リンクをコピーしました");
    } catch (error) {
      // 共有メニューを閉じただけ(AbortError)のときは、何も表示しない
      if (error instanceof DOMException && error.name === "AbortError") return;
      setNotice("コピーできませんでした");
    }
    window.setTimeout(() => setNotice(null), 2500);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void share()}
        aria-label="参加リンクを共有する"
        title="参加リンクを共有する"
        className="min-h-9 shrink-0 rounded-xl border border-tf-line bg-tf-surface2/60 px-2.5 text-xs font-bold transition hover:bg-tf-surface2"
      >
        <span aria-hidden>🔗 </span>招待
      </button>
      {/* 画面の読み上げにも伝わるように、role="status" で出す */}
      <span role="status" className="sr-only">
        {notice}
      </span>
      {notice && (
        <span
          aria-hidden
          className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full bg-tf-ink px-4 py-2 text-sm font-bold text-tf-bg shadow-lg"
        >
          {notice}
        </span>
      )}
    </>
  );
}

/**
 * テーブル名・管理者・オンライン人数と、メンバー一覧(開閉できる)を表示する。
 */
export function TableHeader({
  table,
  members,
  me,
  progress,
  gameName,
  joinPath,
  changeAdmin,
  refresh,
}: {
  table: { name: string; adminUserId: string };
  members: MemberView[];
  /** 閲覧者自身のユーザーID。 */
  me: string;
  /** 入力が済んだ人(例: 回答済みの人)。人数と、名前の横の印に使う。出さない段階では省略する。 */
  progress?: { label: string; userIds: string[] };
  gameName: string;
  /** 参加リンクのパス。 */
  joinPath: string;
  /** 管理者を変更する Server Action を呼ぶ関数。 */
  changeAdmin: (userId: string) => Promise<ActionResult>;
  refresh: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const { busy, error, run } = useAction(refresh);

  const admin = members.find((m) => m.userId === table.adminUserId);
  const onlineCount = members.filter((m) => m.online).length;

  return (
    // 長文の問題で場所を使うので、1行にまとめて、画面には固定しない
    <header className="tf-glass mt-2 rounded-2xl px-3 py-2">
      <div className="flex items-center gap-2 text-sm">
        <h1 className="min-w-0 flex-1 truncate font-black">{table.name}</h1>
        <p className="min-w-0 shrink-0 truncate text-xs text-tf-muted">
          管理者:{" "}
          <span className="font-bold text-tf-text">
            {admin?.displayName ?? "不明"}
          </span>
          {admin && !admin.online && (
            <span className="ml-1 text-red-600">(オフライン)</span>
          )}
        </p>
        <InviteButton joinPath={joinPath} gameName={gameName} />
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="min-h-9 shrink-0 rounded-xl border border-tf-line bg-tf-surface2/60 px-2.5 text-xs transition hover:bg-tf-surface2"
        >
          <span
            aria-hidden
            className="mr-1 inline-block size-2 rounded-full bg-emerald-500"
          />
          {onlineCount}/{members.length}人
          {progress && ` ・ ${progress.label} ${progress.userIds.length}`}{" "}
          {open ? "▲" : "▼"}
        </button>
      </div>

      {open && (
        <div className="mt-2 rounded-xl border border-tf-line bg-tf-surface2/50 p-2">
          <ul>
            {members.map((member) => {
              const isAdmin = member.userId === table.adminUserId;
              const isMe = member.userId === me;
              return (
                <li
                  key={member.userId}
                  className="flex min-h-12 items-center gap-2 px-2"
                >
                  <span
                    aria-label={member.online ? "オンライン" : "オフライン"}
                    className={`size-2.5 shrink-0 rounded-full ${member.online ? "bg-emerald-500" : "bg-tf-muted/40"}`}
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {progress?.userIds.includes(member.userId) && (
                      <span className="mr-1 font-bold text-tf-ink">✓</span>
                    )}
                    {member.displayName}
                    {isMe && (
                      <span className="ml-1 text-xs text-tf-muted">(自分)</span>
                    )}
                  </span>
                  {isAdmin ? (
                    <span className="rounded-md bg-tf-accent px-2 py-0.5 text-xs font-bold text-tf-on-accent">
                      管理者
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        const label = isMe ? "自分" : member.displayName;
                        if (
                          !window.confirm(`管理者を、${label}に変更しますか?`)
                        )
                          return;
                        void run(() => changeAdmin(member.userId));
                      }}
                      className="min-h-11 rounded-lg border border-tf-line px-3 text-sm transition hover:bg-tf-surface2 disabled:opacity-40"
                    >
                      {isMe ? "自分にする" : "管理者にする"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <ErrorMessage message={error} />
        </div>
      )}
    </header>
  );
}
