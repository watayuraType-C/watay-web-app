/**
 * AIによるお題の下書き(ai-draft.ts)のテスト。実際の LLM は呼ばず、応答を差し替える。
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateJson } from "@/lib/gemini";
import { DRAFT_INSTRUCTION, DraftError, generateDraft } from "./ai-draft";

vi.mock("@/lib/gemini", () => ({ generateJson: vi.fn() }));

const draft = { topic: "お題", lowLabel: "小", highLabel: "大" };

beforeEach(() => {
  vi.resetAllMocks();
  // 失敗の場合のテストで、ログが出力されないようにする
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("generateDraft", () => {
  it("検査を通った下書きを返す。希望は、指示ではなく入力として渡す", async () => {
    vi.mocked(generateJson).mockResolvedValue({ ...draft, topic: " お題 " });
    expect(await generateDraft("飲み会向けで")).toEqual(draft);
    const call = vi.mocked(generateJson).mock.calls[0][0];
    expect(call.input).toContain("飲み会向けで");
    expect(call.instruction).toBe(DRAFT_INSTRUCTION);
  });

  it("検査に通らなければ、1回だけ作り直す", async () => {
    vi.mocked(generateJson)
      .mockResolvedValueOnce({ ...draft, lowLabel: "" })
      .mockResolvedValueOnce(draft);
    expect(await generateDraft("")).toEqual(draft);
    expect(generateJson).toHaveBeenCalledTimes(2);
  });

  it("失敗が続いたら、内容を出さず、DraftError にする", async () => {
    vi.mocked(generateJson).mockRejectedValue(new Error("secret detail"));
    const result = generateDraft("");
    await expect(result).rejects.toBeInstanceOf(DraftError);
    await expect(result).rejects.not.toThrow(/secret/);
  });
});
