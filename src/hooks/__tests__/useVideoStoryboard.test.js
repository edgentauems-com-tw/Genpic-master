import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useVideoStoryboardHook from "../useVideoStoryboard";
import { storyboardActions } from "../../components/video/storyboard/storyboardActions";
import { uploadFile } from "../../services/storageService";
import {
  draftVideoStoryboard,
  generateImage,
  inspectVideoStoryboard,
  reviseVideoStoryboard,
  scriptToVideoStoryboard,
  waitForImageJob,
  waitForStoryboardJob,
} from "../../services/aiService";

vi.mock("../../services/aiService", () => ({
  draftVideoStoryboard: vi.fn(),
  generateImage: vi.fn(),
  inspectVideoStoryboard: vi.fn(),
  reviseVideoStoryboard: vi.fn(),
  scriptToVideoStoryboard: vi.fn(),
  waitForImageJob: vi.fn(),
  waitForStoryboardJob: vi.fn(),
}));

vi.mock("../../services/storageService", () => ({
  uploadFile: vi.fn(),
  uploadImageUrl: (id) => `/api/uploads/${id}/image`,
}));
vi.mock("../../lib/imageFile", async (load) => ({ ...await load(), imageUrlToFile: vi.fn(async () => new File(["png"], "frame.png", { type: "image/png" })) }));

const useVideoStoryboard = (props) => useVideoStoryboardHook({ turns: NO_TURNS, ...props });
const NO_TURNS = [];

const shot = (id, action) => ({
  id,
  title: null,
  script: null,
  scriptOriginal: null,
  duration: 3,
  shotSize: "medium",
  angle: "eye-level",
  camera: "static",
  action,
  environment: "",
  characterIds: [],
  references: [],
  startFrameUploadId: null,
});

const storyboard = {
  title: "晨光森林",
  global: { style: "寫實", lighting: "晨光", constraints: [], negative: "", characters: [] },
  shots: [shot("s1", "鏡頭穿過樹林"), shot("s2", "陽光灑落")],
};

const compiled = {
  sendMode: "multi",
  prompt: null,
  multiPrompt: [],
  negativePrompt: null,
  characterMode: "none",
  elements: [],
};

const segmentOf = (value) => [
  { index: 0, shotIds: ["s1", "s2"], durationSeconds: 6, mode: "t2v", chained: false, compiled: value },
];

const barista = {
  id: "c1",
  name: "咖啡師",
  description: "",
  uploadIds: ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"],
  imageLabel: null,
};

const reference = { label: "Image1", uploadId: "33333333-3333-4333-8333-333333333333" };
const generatedId = "44444444-4444-4444-8444-444444444444";
const imageResult = { jobId: "j1", status: "succeeded", model: "tenant-edit", operation: "edit", imageUrl: "data:image/png;base64,AA==" };
const importedBoard = () => ({ ...storyboard, shots: [{ ...storyboard.shots[0], references: [reference] }, storyboard.shots[1]] });

const agentResult = (overrides = {}) => ({
  storyboard,
  warnings: [{ shotId: "s2", code: "static_action", message: "固定鏡頭缺少動作" }],
  segments: segmentOf(compiled),
  explanation: "拆成兩幕",
  ...overrides,
});

describe("useVideoStoryboard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    draftVideoStoryboard.mockResolvedValue(agentResult());
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("drafts a board and records the agent reply with a summary", async () => {
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));

    await act(() => result.current.draft({ brief: "森林晨光", durationSeconds: 6 }));

    expect(draftVideoStoryboard).toHaveBeenCalledWith(
      expect.objectContaining({ modelKey: "kling", brief: "森林晨光", durationSeconds: 6, hasStartFrame: false })
    );
    expect(result.current.board.storyboard).toEqual(storyboard);
    expect(result.current.inspection.status).toBe("ready");
    expect(result.current.messages.map((message) => message.role)).toEqual(["user", "assistant"]);
    expect(result.current.messages[1].summary).toEqual({
      title: "晨光森林",
      seconds: 6,
      shots: [{ id: "s1", warned: false }, { id: "s2", warned: true }],
    });
  });

  it("exposes the job's progress while drafting and keeps its reasoning on the reply", async () => {
    let finish;
    draftVideoStoryboard.mockImplementationOnce(({ onProgress }) => new Promise((resolve) => {
      onProgress({ step: "writing", reasoning: "先決定開場", shots: [] });
      finish = () => {
        onProgress({ steps: ["thinking", "writing", "checking"], step: "checking", reasoning: "", shots: [{ title: "開場" }] });
        resolve(agentResult());
      };
    }));
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));

    let drafting;
    act(() => {
      drafting = result.current.draft({ brief: "森林晨光", durationSeconds: 6 });
    });
    expect(result.current.progress).toMatchObject({ step: "writing", reasoning: "先決定開場" });

    await act(async () => {
      finish();
      await drafting;
    });
    expect(result.current.progress).toBeNull();
    const message = result.current.messages.at(-1);
    expect(message.trace).toMatchObject({
      steps: ["thinking", "writing", "checking"], step: "checking", reasoning: "先決定開場", shotCount: 1,
    });
    expect(message.trace).not.toHaveProperty("shots");
  });

  it("debounces inspection after an edit and keeps the edited storyboard", async () => {
    inspectVideoStoryboard.mockResolvedValue({ warnings: [], segments: segmentOf({ ...compiled, sendMode: "single" }) });
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));
    await act(() => result.current.draft({ brief: "森林晨光", durationSeconds: 6 }));

    act(() => result.current.edit((current) => ({ ...current, shots: current.shots.slice(0, 1) })));
    expect(result.current.inspection.status).toBe("loading");
    expect(inspectVideoStoryboard).not.toHaveBeenCalled();

    await act(() => vi.advanceTimersByTimeAsync(400));

    expect(inspectVideoStoryboard).toHaveBeenCalledTimes(1);
    expect(result.current.board.storyboard.shots).toHaveLength(1);
    expect(result.current.board.warnings).toEqual([]);
    expect(result.current.board.segments[0].compiled.sendMode).toBe("single");
    expect(result.current.inspection.status).toBe("ready");
  });

  it("treats the result as stale and re-inspects when the model changes", async () => {
    inspectVideoStoryboard.mockResolvedValue({ warnings: [], segments: segmentOf(compiled) });
    const { result, rerender } = renderHook((props) => useVideoStoryboard(props), {
      initialProps: { modelKey: "kling", hasStartFrame: false },
    });
    await act(() => result.current.draft({ brief: "森林晨光", durationSeconds: 6 }));

    rerender({ modelKey: "minimax", hasStartFrame: false });
    expect(result.current.inspection.status).toBe("loading");

    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(inspectVideoStoryboard).toHaveBeenCalledWith(expect.objectContaining({ modelKey: "minimax" }));
    expect(result.current.inspection.status).toBe("ready");
  });

  it("surfaces an invalid storyboard from inspection", async () => {
    inspectVideoStoryboard.mockRejectedValue(new Error("第 1 幕缺少動作"));
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));
    await act(() => result.current.draft({ brief: "森林晨光", durationSeconds: 6 }));

    act(() => result.current.edit((current) => current, "s1"));
    await act(() => vi.advanceTimersByTimeAsync(400));

    expect(result.current.inspection).toMatchObject({ status: "invalid", error: "第 1 幕缺少動作" });
  });

  it("revises one shot and marks only that shot as changed", async () => {
    reviseVideoStoryboard.mockResolvedValue(agentResult({ changedShotIds: ["s2"], explanation: "已改第 2 幕" }));
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: true }));
    await act(() => result.current.draft({ brief: "森林晨光", durationSeconds: 6 }));

    await act(() => result.current.revise({ instruction: "更具體", shotIds: ["s2"], label: "請 AI 重寫第 2 幕" }));

    expect(reviseVideoStoryboard).toHaveBeenCalledWith(
      expect.objectContaining({ storyboard, instruction: "更具體", shotIds: ["s2"], hasStartFrame: true })
    );
    expect(result.current.board.changedShotIds).toEqual(["s2"]);
    expect(result.current.board.revision).toBe(2);
    expect(result.current.messages.at(-2).text).toBe("請 AI 重寫第 2 幕");
  });

  it("marks the drafted preset track as the AI pick and keeps it through revisions", async () => {
    const scored = { ...storyboard, global: { ...storyboard.global, bgm: { source: "preset", trackId: "warm-chill", volume: "medium" } } };
    draftVideoStoryboard.mockResolvedValue(agentResult({ storyboard: scored }));
    reviseVideoStoryboard.mockResolvedValue(agentResult({ changedShotIds: ["s2"] }));
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));

    await act(() => result.current.draft({ brief: "品牌故事", durationSeconds: 6 }));
    expect(result.current.board.recommendedTrackId).toBe("warm-chill");

    await act(() => result.current.revise({ instruction: "更具體", shotIds: ["s2"], label: "請 AI 重寫第 2 幕" }));
    expect(result.current.board.recommendedTrackId).toBe("warm-chill");

    act(() => result.current.open(scored));
    expect(result.current.board.recommendedTrackId).toBeNull();
  });

  it("keeps the source video of a reopened board through revisions but not a new draft", async () => {
    reviseVideoStoryboard.mockResolvedValue(agentResult({ changedShotIds: ["s2"] }));
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));

    act(() => result.current.open(storyboard, { baseProjectId: "p1" }));
    await act(() => result.current.revise({ instruction: "更具體", shotIds: ["s2"], label: "請 AI 重寫第 2 幕" }));
    expect(result.current.board.baseProjectId).toBe("p1");

    await act(() => result.current.draft({ brief: "換成夜景", durationSeconds: 6 }));
    expect(result.current.board.baseProjectId).toBeNull();
  });

  it("loads thumbnails of a reopened board from its owned uploads", () => {
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));

    act(() => result.current.open({
      ...importedBoard(),
      global: { ...storyboard.global, characters: [barista] },
    }));

    expect(result.current.previews).toEqual({
      [barista.uploadIds[0]]: `/api/uploads/${barista.uploadIds[0]}/image`,
      [barista.uploadIds[1]]: `/api/uploads/${barista.uploadIds[1]}/image`,
      [reference.uploadId]: `/api/uploads/${reference.uploadId}/image`,
    });
  });

  it("shows agent failures in the conversation", async () => {
    draftVideoStoryboard.mockRejectedValue(new Error("分鏡 AI 逾時"));
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));

    await act(() => result.current.draft({ brief: "森林晨光", durationSeconds: 6 }));

    expect(result.current.board).toBeNull();
    expect(result.current.pending).toBeNull();
    expect(result.current.messages.at(-1)).toMatchObject({ kind: "error", text: "分鏡 AI 逾時" });
  });

  it("keeps the board's characters when drafting again", async () => {
    const cast = {
      ...storyboard,
      global: { ...storyboard.global, characters: [barista] },
      shots: [{ ...storyboard.shots[0], characterIds: ["c1"] }, storyboard.shots[1]],
    };
    draftVideoStoryboard.mockResolvedValueOnce(agentResult({ storyboard: cast }));
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));

    await act(() => result.current.draft({ brief: "咖啡廣告", durationSeconds: 6 }));
    await act(() => result.current.draft({ brief: "換成夜景", durationSeconds: 6 }));

    expect(draftVideoStoryboard.mock.calls[0][0].characters).toEqual([]);
    expect(draftVideoStoryboard.mock.calls[1][0].characters).toEqual([barista]);
  });

  it("removing a character also clears it from every shot", async () => {
    const cast = {
      ...storyboard,
      global: { ...storyboard.global, characters: [barista] },
      shots: storyboard.shots.map((item) => ({ ...item, characterIds: ["c1"] })),
    };
    draftVideoStoryboard.mockResolvedValueOnce(agentResult({ storyboard: cast }));
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: true }));
    await act(() => result.current.draft({ brief: "咖啡廣告", durationSeconds: 6 }));

    act(() => storyboardActions(result.current).removeCharacter("c1"));

    expect(result.current.board.storyboard.global.characters).toEqual([]);
    expect(result.current.board.storyboard.shots.map((item) => item.characterIds)).toEqual([[], []]);
  });

  it("uploads character images, remembers a preview, and rejects files over 10MB", async () => {
    vi.useRealTimers(); // FileReader never settles under fake timers.
    uploadFile.mockResolvedValue({ uploadId: "AAAAAAAA-1111-4111-8111-111111111111" });
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: true }));
    const file = new File(["png"], "front.png", { type: "image/png" });

    let uploadId;
    await act(async () => {
      uploadId = await result.current.uploadImage(file);
    });

    expect(uploadId).toBe("aaaaaaaa-1111-4111-8111-111111111111");
    expect(result.current.previews[uploadId]).toMatch(/^data:image\/png/);

    const large = new File(["x"], "large.png", { type: "image/png" });
    Object.defineProperty(large, "size", { value: 10 * 1024 * 1024 + 1 });
    await expect(result.current.uploadImage(large)).rejects.toThrow("角色參考圖必須小於 10MB");
  });

  it("imports a script document by upload id and keeps its reference previews", async () => {
    const imageId = "33333333-3333-4333-8333-333333333333";
    const imported = {
      ...storyboard,
      shots: [{ ...storyboard.shots[0], references: [{ label: "Image1", uploadId: imageId }] }, storyboard.shots[1]],
    };
    uploadFile.mockResolvedValue({ uploadId: "doc-1" });
    scriptToVideoStoryboard.mockResolvedValue(
      agentResult({ storyboard: imported, referencePreviews: { [imageId]: "data:image/webp;base64,AA" } })
    );
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));
    const file = new File(["docx"], "腳本.docx");

    await act(() => result.current.importScript({ file }));

    expect(uploadFile).toHaveBeenCalledWith(file, "document");
    expect(scriptToVideoStoryboard).toHaveBeenCalledWith(
      expect.objectContaining({ modelKey: "kling", uploadId: "doc-1", hasStartFrame: false })
    );
    expect(scriptToVideoStoryboard.mock.calls[0][0]).not.toHaveProperty("script");
    expect(result.current.messages[0].text).toBe("匯入腳本文件：腳本.docx");
    expect(result.current.previews[imageId]).toBe("data:image/webp;base64,AA");
    expect(result.current.board.storyboard.shots[0].references).toEqual([{ label: "Image1", uploadId: imageId }]);
  });

  it("drafts from an uploaded source document with the composer text as instructions", async () => {
    uploadFile.mockResolvedValue({ uploadId: "doc-1" });
    draftVideoStoryboard.mockResolvedValueOnce(agentResult());
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));
    const file = new File(["pdf"], "洗手SOP.pdf");

    await act(() => result.current.draftFromDocument({ file, brief: "給新進員工", durationSeconds: 30 }));

    expect(uploadFile).toHaveBeenCalledWith(file, "document");
    expect(draftVideoStoryboard).toHaveBeenCalledWith(
      expect.objectContaining({ modelKey: "kling", uploadId: "doc-1", brief: "給新進員工", durationSeconds: 30 })
    );
    expect(result.current.messages[0].text).toBe("依文件發想分鏡：洗手SOP.pdf\n給新進員工");
    expect(result.current.board).not.toBeNull();

    await act(() => result.current.draftFromDocument({ file: new File(["x"], "簡報.pptx"), brief: "", durationSeconds: 30 }));
    expect(uploadFile).toHaveBeenCalledTimes(1);
    expect(result.current.messages.at(-1)).toMatchObject({ kind: "error", text: "文件只支援 DOCX、TXT、MD、PDF" });
  });

  it("rejects unsupported script documents before uploading", async () => {
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));

    await act(() => result.current.importScript({ file: new File(["x"], "腳本.pdf") }));

    expect(uploadFile).not.toHaveBeenCalled();
    expect(result.current.messages.at(-1)).toMatchObject({ kind: "error", text: "腳本文件只支援 DOCX、TXT、MD" });
  });

  it("promotes an owned reference without duplicating its image; a second angle completes the character", async () => {
    const board = importedBoard();
    const second = { label: "Image2", uploadId: generatedId };
    board.shots[1] = { ...board.shots[1], references: [second] };
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));
    act(() => result.current.open(board));
    act(() => storyboardActions(result.current).promoteReference("s1", reference));
    expect(result.current.board.storyboard.global.characters).toEqual([{ id: "c1", name: "Image1", description: "", imageLabel: "Image1", uploadIds: [reference.uploadId] }]);
    expect(result.current.board.storyboard.shots[0].characterIds).toEqual(["c1"]);
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(result.current.inspection).toMatchObject({ status: "invalid", error: expect.stringContaining("不同角度") });
    expect(inspectVideoStoryboard).not.toHaveBeenCalled();
    act(() => storyboardActions(result.current).promoteReference("s2", second, "c1"));
    act(() => storyboardActions(result.current).promoteReference("s2", second, "c1"));
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(inspectVideoStoryboard).toHaveBeenCalledWith(expect.objectContaining({
      storyboard: expect.objectContaining({ global: expect.objectContaining({ characters: [expect.objectContaining({ imageLabel: "Image1", uploadIds: [reference.uploadId, generatedId] })] }) }),
    }));
    expect(result.current.board.storyboard.shots[1].characterIds).toEqual(["c1"]);
    expect(uploadFile).not.toHaveBeenCalled();
  });

  it("sets the clean 16:9 frame only after the owned reference edit succeeds and its result upload completes", async () => {
    const board = importedBoard();
    generateImage.mockResolvedValue({ jobId: "j1", model: "tenant-edit" });
    waitForImageJob.mockResolvedValue(imageResult);
    uploadFile.mockResolvedValue({ uploadId: generatedId });
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));
    act(() => result.current.open(board));
    await act(() => result.current.generateFrame("s1", reference.uploadId));
    expect(generateImage).toHaveBeenCalledWith(expect.objectContaining({ referenceUploadId: reference.uploadId, aspectRatio: "16:9", purpose: "freeform", imageLanguage: "none" }));
    expect(uploadFile).toHaveBeenCalledWith(expect.any(File), "image");
    expect(result.current.board.storyboard.shots[0]).toMatchObject({ startFrameUploadId: generatedId, references: [reference] });
    expect(result.current.previews[generatedId]).toBe(imageResult.imageUrl);

    uploadFile.mockRejectedValueOnce(new Error("上傳中斷"));
    await act(() => result.current.generateFrame("s1", reference.uploadId));
    expect(result.current.frame).toMatchObject({ shotId: "s1", error: "上傳中斷" });
    expect(result.current.board.storyboard.shots[0].startFrameUploadId).toBe(generatedId);
  });

  it("does not replace a changed scene or start a clean frame for an ineligible shot", async () => {
    let finish;
    generateImage.mockResolvedValue({ jobId: "j1", model: "tenant-edit" });
    waitForImageJob.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: true }));
    const board = importedBoard();
    board.shots[1] = { ...board.shots[1], cut: true, references: [reference] };
    act(() => result.current.open(board));
    await act(() => result.current.generateFrame("s1", reference.uploadId));
    expect(generateImage).not.toHaveBeenCalled();
    let work;
    await act(async () => { work = result.current.generateFrame("s2", reference.uploadId); });
    expect(result.current.pending).toBe("frame");
    act(() => storyboardActions(result.current).updateShot("s2", { cut: false }));
    await act(async () => { finish(imageResult); await work; });
    expect(uploadFile).not.toHaveBeenCalled();
    expect(result.current.frame.error).toContain("未套用");
    expect(result.current.board.storyboard.shots[1].startFrameUploadId).toBeNull();
  });

  it("saves the reordered shots, preserves an opening frame at a scene cut and rejects a conflicting first frame", async () => {
    const board = importedBoard();
    board.shots[0].startFrameUploadId = reference.uploadId;
    const { result, rerender } = renderHook((props) => useVideoStoryboard(props), { initialProps: { modelKey: "kling", hasStartFrame: false } });
    act(() => result.current.open(board));
    act(() => storyboardActions(result.current).reorder("s2", "s1"));
    const saved = result.current.board.storyboard;
    expect(saved.shots.map((item) => item.id)).toEqual(["s2", "s1"]);
    expect(saved.shots[1]).toMatchObject({ cut: true, startFrameUploadId: reference.uploadId });
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(inspectVideoStoryboard).toHaveBeenCalledWith(expect.objectContaining({ storyboard: saved }));
    rerender({ modelKey: "kling", hasStartFrame: true });
    expect(storyboardActions(result.current).reorder("s1", "s2")).toContain("工作區已附加首影格");
    expect(result.current.board.storyboard).toBe(saved);
  });

  it("clears a start frame when its shot no longer starts a segment", async () => {
    const imageId = "33333333-3333-4333-8333-333333333333";
    const imported = {
      ...storyboard,
      shots: [storyboard.shots[0], { ...storyboard.shots[1], cut: true, references: [{ label: "Image1", uploadId: imageId }] }],
    };
    draftVideoStoryboard.mockResolvedValueOnce(agentResult({ storyboard: imported }));
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));
    await act(() => result.current.draft({ brief: "咖啡廣告", durationSeconds: 6 }));

    act(() => storyboardActions(result.current).setStartFrame("s2", imageId));
    expect(result.current.board.storyboard.shots[1].startFrameUploadId).toBe(imageId);

    act(() => storyboardActions(result.current).updateShot("s2", { cut: false }));
    expect(result.current.board.storyboard.shots[1]).toMatchObject({ cut: false, startFrameUploadId: null });
  });

  it("restores a saved conversation and waits again for its running agent job", async () => {
    waitForStoryboardJob.mockResolvedValue(agentResult());
    const initial = {
      messages: [{ id: "m1", createdAt: 1, role: "user", text: "森林晨光" }],
      board: null,
      pendingAgent: { jobId: "job-1", kind: "draft" },
    };
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false, initial }));

    expect(result.current.pending).toBe("draft");
    await act(async () => {});

    expect(waitForStoryboardJob).toHaveBeenCalledWith(expect.objectContaining({ jobId: "job-1" }));
    expect(result.current.pending).toBeNull();
    expect(result.current.board.storyboard).toEqual(storyboard);
    expect(result.current.messages.map((message) => message.role)).toEqual(["user", "assistant"]);
  });

  it("asks before drafting, then continues the same request with the user's answer", async () => {
    draftVideoStoryboard.mockResolvedValueOnce({
      question: "要介紹哪一項產品？",
      request: { action: "draft", brief: "產品介紹「早安」", uploadId: "doc-1", characters: [barista] },
    });
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));
    await act(() => result.current.draft({ brief: "產品介紹「早安」", durationSeconds: 6 }));
    expect(result.current.board).toBeNull();
    expect(result.current.question.text).toBe("要介紹哪一項產品？");

    await act(() => result.current.answer({ text: "咖啡機", durationSeconds: 6 }));

    expect(draftVideoStoryboard).toHaveBeenLastCalledWith(expect.objectContaining({
      brief: "產品介紹「早安」\n咖啡機", uploadId: "doc-1", characters: [barista],
      history: [
        { role: "user", text: "產品介紹「早安」" },
        { role: "assistant", text: "要介紹哪一項產品？" },
      ],
    }));
    expect(result.current.messages.at(-2).text).toBe("咖啡機");
    expect(result.current.question).toBeNull();
    expect(result.current.board).not.toBeNull();
  });

  it("keeps the board untouched while a revision waits for an answer", async () => {
    const { result } = renderHook(() => useVideoStoryboard({ modelKey: "kling", hasStartFrame: false }));
    await act(() => result.current.draft({ brief: "森林晨光", durationSeconds: 6 }));
    const before = result.current.board;
    reviseVideoStoryboard.mockResolvedValueOnce({
      question: "要改哪一幕？", request: { action: "revise", instruction: "改一下" },
    });

    await act(() => result.current.revise({ instruction: "改一下" }));
    expect(result.current.board).toBe(before);
    expect(result.current.inspection.status).toBe("ready");

    reviseVideoStoryboard.mockResolvedValueOnce(agentResult({ changedShotIds: ["s2"] }));
    await act(() => result.current.answer({ text: "第 2 幕改夜景" }));
    expect(reviseVideoStoryboard).toHaveBeenLastCalledWith(expect.objectContaining({
      storyboard, instruction: "改一下\n第 2 幕改夜景",
    }));
    expect(result.current.board.changedShotIds).toEqual(["s2"]);
  });
});
