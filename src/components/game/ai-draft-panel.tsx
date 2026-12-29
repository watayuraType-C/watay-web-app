/**
 * 出題フォームの「✨ AIで考える」。作りたい問題の希望を送ると、出題の下書きを、フォームに入れる。
 * 希望は、文章か、音声入力で書ける。下書きは、あとから自由に直せる。
 */
"use client";

import { useState } from "react";
import type { ActionResult } from "@/features/game/action-result";
import { MAX_REQUEST_LENGTH } from "@/features/game/schema";
import { ErrorMessage, PRIMARY_BUTTON, SECONDARY_BUTTON, TEXTAREA } from "./ui";
import { useSpeechInput } from "./use-speech-input";

/**
 * AIで考えるボタンと、希望の入力欄を表示する。
 * `hasContent` は、フォームにすでに入力があるか。あるときは、上書きする前に確認する。
 */
export function AiDraftPanel<Draft>({
  requestDraft,
  placeholder,
  hasContent,
  onApply,
}: {
  /** 希望を送って、下書きを受け取る関数(ゲームごとの Server Action を呼ぶ)。 */
  requestDraft: (request: string) => Promise<ActionResult<Draft>>;
  /** 希望の入力欄に出す例。 */
  placeholder: string;
  hasContent: boolean;
  onApply: (draft: Draft) => void;
}) {
  const [open, setOpen] = useState(false);
  const [request, setRequest] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // 話した言葉が確定するたびに、希望の末尾に足す(上限を超えない範囲で)
  const speech = useSpeechInput((text) =>
    setRequest((old) => (old + text).slice(0, MAX_REQUEST_LENGTH)),
  );

  async function create() {
    if (
      hasContent &&
      !window.confirm("いまの入力を、AIが作った内容で置き換えますか?")
    ) {
      return;
    }
    // 話している途中なら、止めてから送る
    if (speech.listening) speech.toggle();
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      const result = await requestDraft(request);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onApply(result.data);
      setDone(true);
    } catch {
      setError("通信に失敗しました。もう一度お試しください");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${SECONDARY_BUTTON} min-h-11 text-sm`}
      >
        ✨ AIで考える
      </button>
    );
  }

  return (
    <section
      aria-label="AIで考える"
      className="flex flex-col gap-2 rounded-xl border border-tf-accent/40 bg-tf-accent/10 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-black">✨ AIで考える</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="min-h-9 px-2 text-xs text-tf-muted underline"
        >
          閉じる
        </button>
      </div>
      <label htmlFor="ai-request" className="text-xs text-tf-muted">
        どんな問題にしたいか、書いてください(空のままでも、おまかせで作ります)
      </label>
      <textarea
        id="ai-request"
        value={request}
        onChange={(event) => setRequest(event.target.value)}
        rows={3}
        maxLength={MAX_REQUEST_LENGTH}
        placeholder={placeholder}
        className={TEXTAREA}
      />
      {speech.listening && (
        <p role="status" className="text-xs text-tf-muted">
          🎤 聞いています…{speech.interim && `「${speech.interim}」`}
        </p>
      )}
      <ErrorMessage message={speech.error} />
      <div className="flex gap-2">
        {/* 音声入力に対応していないブラウザでは、ボタン自体を出さない */}
        {speech.supported && (
          <button
            type="button"
            onClick={speech.toggle}
            aria-pressed={speech.listening}
            disabled={busy}
            // 共通のボタンは幅いっぱいなので、ここでは使わず、内容の幅にして、「作る」と並べる
            className={`tf-glass min-h-12 shrink-0 rounded-2xl px-4 text-sm font-bold transition hover:bg-tf-surface2/70 disabled:cursor-not-allowed disabled:opacity-40 ${
              speech.listening ? "ring-2 ring-red-500" : ""
            }`}
          >
            {speech.listening ? "■ 止める" : "🎤 音声入力"}
          </button>
        )}
        <button
          type="button"
          onClick={() => void create()}
          disabled={busy}
          className={`${PRIMARY_BUTTON} text-base`}
        >
          {busy ? "考えています…" : "作る"}
        </button>
      </div>
      <ErrorMessage message={error} />
      {done && !busy && !error && (
        <p role="status" className="text-xs text-tf-muted">
          下の入力欄に入れました。自由に直せます(作り直すこともできます)。
        </p>
      )}
    </section>
  );
}
