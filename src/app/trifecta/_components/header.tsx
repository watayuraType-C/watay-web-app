/**
 * ゲーム画面の上部。テーブル名、管理者(変更ボタン)、オンライン人数を表示する。
 * 管理者がオフラインでも、他のメンバーが自分に管理者を変更して、進められるようにする。
 */
"use client";

import { useState } from "react";
import type { TableStateView } from "@/features/trifecta/state";
import { changeAdminAction } from "../actions";
import { ErrorMessage } from "./ui";
import { useAction } from "./use-action";

/**
 * テーブル名・管理者・オンライン人数と、メンバー一覧(開閉できる)を表示する。
 */
export function Header({
  state,
  refresh,
}: {
  state: TableStateView;
  refresh: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const { busy, error, run } = useAction(refresh);

  const admin = state.members.find((m) => m.userId === state.table.adminUserId);
  const onlineCount = state.members.filter((m) => m.online).length;

  return (
    <header className="tf-glass sticky top-2 z-10 mt-2 rounded-2xl px-4 py-3">
      <h1 className="truncate text-lg font-black tracking-wide">
        {state.table.name}
      </h1>
      <div className="mt-1 flex items-center justify-between gap-2 text-sm">
        <p className="min-w-0 truncate text-tf-muted">
          管理者:{" "}
          <span className="font-bold text-tf-text">
            {admin?.displayName ?? "不明"}
          </span>
          {admin && !admin.online && (
            <span className="ml-1 text-red-600">(オフライン)</span>
          )}
        </p>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="min-h-11 shrink-0 rounded-xl border border-tf-line bg-tf-surface2/60 px-3 transition hover:bg-tf-surface2"
        >
          <span
            aria-hidden
            className="mr-1.5 inline-block size-2 rounded-full bg-emerald-500"
          />
          オンライン {onlineCount}/{state.members.length}人 {open ? "▲" : "▼"}
        </button>
      </div>

      {open && (
        <div className="mt-2 rounded-xl border border-tf-line bg-tf-surface2/50 p-2">
          <ul>
            {state.members.map((member) => {
              const isAdmin = member.userId === state.table.adminUserId;
              const isMe = member.userId === state.me;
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
                        void run(() =>
                          changeAdminAction(state.table.id, member.userId),
                        );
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
