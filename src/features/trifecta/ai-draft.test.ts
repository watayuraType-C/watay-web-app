/**
 * AIによる出題の下書き(ai-draft.ts)のテスト。実際の LLM は呼ばず、応答を差し替える。
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateJson } from "@/lib/gemini";
import { DRAFT_INSTRUCTION, DraftError, generateDraft } from "./ai-draft";

vi.mock("@/lib/gemini", () => ({ generateJson: vi.fn() }));

const options = ["あ", "い", "う", "え", "お", "か", "き"];

beforeEach(() => {
  vi.resetAllMocks();
  // 失敗の場合のテストで、ログが出力されないようにする
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("generateDraft", () => {
  it("検査を通った質問と選択肢を返す(前後の空白は除く)", async () => {
    vi.mocked(generateJson).mockResolvedValue({
      question: "  無人島に持っていくなら?  ",
      options: [" あ ", ...options.slice(1)],
    });
    expect(await generateDraft("無人島の話")).toEqual({
      question: "無人島に持っていくなら?",
      options,
    });
  });

  it("管理者の希望は、指示ではなく、入力として渡す", async () => {
    vi.mocked(generateJson).mockResolvedValue({ question: "Q", options });
    await generateDraft("飲み会向けで");
    const call = vi.mocked(generateJson).mock.calls[0][0];
    expect(call.input).toContain("飲み会向けで");
    expect(call.instruction).toBe(DRAFT_INSTRUCTION);
    expect(call.instruction).not.toContain("飲み会向けで");
  });

  it("希望が空なら、おまかせの文を渡す", async () => {
    vi.mocked(generateJson).mockResolvedValue({ question: "Q", options });
    await generateDraft("   ");
    expect(vi.mocked(generateJson).mock.calls[0][0].input).toContain(
      "おまかせ",
    );
  });

  it("検査に通らなければ、1回だけ作り直す", async () => {
    vi.mocked(generateJson)
      .mockResolvedValueOnce({
        question: "Q",
        options: ["あ", "あ", ...options.slice(2)],
      })
      .mockResolvedValueOnce({ question: "Q2", options });
    expect((await generateDraft("")).question).toBe("Q2");
    expect(generateJson).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["重複", { question: "Q", options: ["あ", "あ", ...options.slice(2)] }],
    ["空の選択肢", { question: "Q", options: ["", ...options.slice(1)] }],
    ["質問が長すぎる", { question: "あ".repeat(301), options }],
    [
      "選択肢が長すぎる",
      { question: "Q", options: ["あ".repeat(301), ...options.slice(1)] },
    ],
  ])("%s が2回続いたら、失敗にする", async (_name, bad) => {
    vi.mocked(generateJson).mockResolvedValue(bad);
    await expect(generateDraft("")).rejects.toBeInstanceOf(DraftError);
    expect(generateJson).toHaveBeenCalledTimes(2);
  });

  it("LLM の呼び出しが失敗しても、内容を出さず、DraftError にする", async () => {
    vi.mocked(generateJson).mockRejectedValue(new Error("secret detail"));
    const result = generateDraft("");
    await expect(result).rejects.toBeInstanceOf(DraftError);
    await expect(result).rejects.not.toThrow(/secret/);
  });
});

describe("プロンプトの方針", () => {
  it("ルールと、楽しさ重視・参加者の目線を伝えている", () => {
    expect(DRAFT_INSTRUCTION).toContain("TRIFECTA");
    expect(DRAFT_INSTRUCTION).toContain("楽しさ");
    expect(DRAFT_INSTRUCTION).toContain("参加者の目線");
    expect(DRAFT_INSTRUCTION).toContain("上位3つ");
  });
});
