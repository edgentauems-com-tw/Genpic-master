import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { env } from "node:process";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const db = require("../db");
const llm = require("../llmRuntime");
const models = require("../llmModels");
const sidecar = require("../pptMasterClient");
const storage = require("../blobStorage");
const uploadStorage = require("../uploadStorage");
const documentParser = require("../documentParser");
const author = require("../deckAuthor");
const images = require("../deckImages");
const policy = require("../modelPolicy");
const { DEFAULT_DESIGN_SYSTEM } = require("../deckDesign");
const { slideFileName } = require("../deckContract");
const JSZip = require("jszip");
const realSidecar = { ...sidecar };
llm.generateJson = vi.fn();
llm.streamResponse = vi.fn();
models.resolveRoleModel = vi.fn();
for (const key of ["getCatalog", "getFonts", "createDeck", "exportDeck", "deleteDeck"]) sidecar[key] = vi.fn();
for (const key of ["uploadGeneratedBlob", "downloadGeneratedBlob", "deleteGeneratedBlob"]) storage[key] = vi.fn();
uploadStorage.downloadUploadBuffer = vi.fn();
documentParser.parseDocumentBuffer = vi.fn();
author.generateDesignSystem = vi.fn();
author.authorDeck = vi.fn();
images.generateDeckImages = vi.fn();
policy.ensureModelPolicy = vi.fn();
const chats = require("../deckChats");
const jobs = require("../deckJobs");

const databaseUrl = env.PIXORA_DECK_TEST_DATABASE_URL;
const sidecarUrl = env.PIXORA_DECK_TEST_SIDECAR_URL;
const owner = { tenantId: randomUUID(), userId: randomUUID() };
const stranger = { ...owner, userId: randomUUID() };
const outline = { title: "成本報告", slides: ["期初", "人力", "設備", "結論"].map((title) => ({ title, key_points: ["已確認內容"] })) };
const plan = { kind: "outline", reply: "請核對大綱", settings: { slideCount: 4, imageDensity: "none" }, outline };
const CHOICE_PROMPT = "決定這份簡報的設定";
const isChoice = ({ systemMessage }) => systemMessage.includes(CHOICE_PROMPT);

describe.skipIf(!databaseUrl)("deck chats with migrated PostgreSQL", () => {
  let chatId;
  beforeAll(async () => {
    env.DATABASE_URL = databaseUrl;
    await db.query("INSERT INTO tenants (id, name) VALUES ($1, 'Deck tests')", [owner.tenantId]);
    await db.query("INSERT INTO users (id, tenant_id, email) VALUES ($1, $2, $3), ($4, $2, $5)",
      [owner.userId, owner.tenantId, `${owner.userId}@example.test`, stranger.userId, `${stranger.userId}@example.test`]);
  });
  afterAll(async () => {
    await db.query("DELETE FROM deck_chats WHERE tenant_id = $1", [owner.tenantId]);
    await db.query("DELETE FROM users WHERE tenant_id = $1", [owner.tenantId]);
    await db.query("DELETE FROM tenants WHERE id = $1", [owner.tenantId]);
    await db.getPool().end();
  });
  beforeEach(async () => {
    await db.query("DELETE FROM deck_chats WHERE tenant_id = $1", [owner.tenantId]);
    await db.query("DELETE FROM uploads WHERE tenant_id = $1", [owner.tenantId]);
    vi.resetAllMocks();
    ({ id: chatId } = await chats.createChat(owner));
    choice = { settings: { slideCount: 4, recipeId: "general", imageDensity: "none" }, requested: [], reason: "四頁足以說明成本" };
    models.resolveRoleModel.mockResolvedValue({});
    llm.streamResponse.mockResolvedValue({ text: "無", reasoning: "", toolCalls: [], searches: [] });
    sidecar.getCatalog.mockResolvedValue({});
    sidecar.getFonts.mockResolvedValue({});
    sidecar.createDeck.mockResolvedValue({ deckId: "fixture" });
    sidecar.exportDeck.mockResolvedValue(Buffer.from("test pptx"));
    images.generateDeckImages.mockResolvedValue({});
    sidecar.deleteDeck.mockResolvedValue();
    policy.ensureModelPolicy.mockResolvedValue({ defaultModel: "test-model" });
    author.generateDesignSystem.mockResolvedValue(DEFAULT_DESIGN_SYSTEM);
    author.authorDeck.mockImplementation(async ({ outline, retained }) => ({
      authored: outline.slides.map((slide) => ({
        slide, svg: retained[slide.slideId] || `<svg><text>${slide.title}</text></svg>`,
      })),
    }));
  });

  const read = () => chats.readCurrent(owner);
  let choice;
  const turn = async (response, request = { text: "直接做四頁" }) => {
    llm.generateJson.mockImplementation(async (call) => (isChoice(call) ? choice : response));
    const { revision } = await read();
    await chats.enqueueTurn({ ...owner, chatId, revision, requestId: randomUUID(), request });
    expect(await chats.processNextDeckTurn()).toBe(true);
    return read();
  };
  const confirm = (state, requestId = randomUUID(), identity = owner) => jobs.createDeckJob({
    ...identity, chatId, requestId, proposalId: state.proposal.id,
    baseVersionId: state.proposal.baseVersionId, revision: state.revision,
  });
  const uploadTemplate = async (userId = owner.userId) => {
    const id = randomUUID();
    await db.query(
      `INSERT INTO uploads (id, tenant_id, user_id, purpose, original_file_name, content_type,
        size_bytes, blob_name, status, expires_at)
       VALUES ($1, $2, $3, 'document', '公司範本.pptx', $4, 8, $5, 'ready', now() + interval '1 hour')`,
      [id, owner.tenantId, userId, sidecar.PPTX_CONTENT_TYPE, `ready/${id}`]
    );
    return id;
  };

  it("keeps styles separate from content through clarification, replacement and removal", async () => {
    const foreign = await uploadTemplate(stranger.userId);
    await expect(chats.enqueueTurn({
      ...owner, chatId, revision: 0, requestId: randomUUID(), request: { text: "製作報告", templateUploadId: foreign },
    })).rejects.toMatchObject({ status: 404 });
    const templateUploadId = await uploadTemplate();
    await turn({ kind: "question", reply: "請指定用途" }, { text: "成本", templateUploadId });
    const draft = await turn({ ...plan, settings: { ...plan.settings, styleId: "unrelated" } });
    expect(draft.proposal.snapshot.templateName).toBe("公司範本.pptx");
    expect(draft.proposal.snapshot.settings.styleId).toBeUndefined();
    expect(JSON.stringify(draft)).not.toContain(templateUploadId);
    expect(JSON.stringify(llm.generateJson.mock.calls)).not.toContain("公司範本");
    expect(documentParser.parseDocumentBuffer).not.toHaveBeenCalled();
    const cleared = await turn(null, { templateUploadId: null });
    expect(cleared.proposal.snapshot.templateName).toBeUndefined();
    expect(cleared.proposal.snapshot.outline).toEqual(draft.proposal.snapshot.outline);
    const replaced = await turn(null, { templateUploadId });
    expect(replaced.proposal.snapshot.templateName).toBe("公司範本.pptx");
    expect(replaced.proposal.snapshot.outline).toEqual(draft.proposal.snapshot.outline);
  });

  it("plans from web research and keeps the searches on the turn", async () => {
    const search = { id: "ws_1", status: "completed", query: "Edgenta UEMS",
      sources: [{ url: "https://www.edgentauems.com.tw/", title: "Edgenta UEMS" }] };
    let live;
    llm.streamResponse.mockImplementationOnce(async ({ onSearch, onReasoningDelta }) => {
      onReasoningDelta("先確認公司資料");
      onSearch({ id: "ws_1", status: "searching", query: "", sources: [] });
      await vi.waitFor(async () => {
        live = (await read()).turns.at(-1);
        expect(live.searches).toHaveLength(1);
      });
      return { text: "- 提供醫院設施管理（https://www.edgentauems.com.tw/）", reasoning: "", toolCalls: [], searches: [search] };
    });
    const state = await turn(plan, { text: "參考 https://www.edgentauems.com.tw/ 做公司介紹" });
    expect(JSON.parse(llm.generateJson.mock.calls.at(-1)[0].userMessage).webResearch).toContain("醫院設施管理");
    expect(live).toMatchObject({
      status: "processing", searches: [{ id: "ws_1", status: "searching" }],
      progress: { steps: ["researching", "settings", "outline"], step: "researching", reasoning: "先確認公司資料" },
    });
    expect(state.turns.at(-1)).toMatchObject({
      searches: [search], progress: { step: "outline", reasoning: "先確認公司資料" },
    });

    llm.streamResponse.mockImplementationOnce(async ({ onSearch }) => {
      onSearch({ id: "ws_2", status: "searching", query: "", sources: [] });
      throw new Error("stream failed");
    });
    const failed = await turn(plan, { text: "再補充最新消息" });
    expect(failed.turns.at(-1)).toMatchObject({
      status: "failed", searches: [{ id: "ws_2", status: "failed", query: "", sources: [] }],
    });
  });

  it("clears an idle chat with its versions and stored decks, but never a busy or foreign one", async () => {
    const first = await confirm(await turn(plan));
    await expect(chats.deleteChat({ ...owner, chatId })).rejects.toMatchObject({ status: 409, code: "chat_busy" });
    await jobs.processNextDeckJob();
    const { rows: [saved] } = await db.query("SELECT result_blob_name FROM deck_generation_jobs WHERE id = $1", [first.id]);
    await db.query("UPDATE deck_generation_jobs SET assets = $2 WHERE id = $1", [first.id, { 2: "decks/shared.png" }]);
    await expect(chats.deleteChat({ ...stranger, chatId })).rejects.toMatchObject({ status: 404 });

    await chats.deleteChat({ ...owner, chatId });
    expect(await read()).toBeNull();
    expect((await db.query("SELECT 1 FROM deck_generation_jobs WHERE id = $1", [first.id])).rowCount).toBe(0);
    expect(storage.deleteGeneratedBlob.mock.calls.map(([{ blobName }]) => blobName).sort())
      .toEqual([saved.result_blob_name, "decks/shared.png"].sort());
  });

  it("requires the latest confirmation, deduplicates concurrent work and publishes exactly the approved roster", async () => {
    const draft = await turn(plan);
    const approved = await turn({ ...plan, outline: { ...outline, title: "已核對的標題" } });
    expect(approved.jobs).toEqual([]);
    expect(sidecar.exportDeck).not.toHaveBeenCalled();
    await expect(confirm(draft)).rejects.toMatchObject({ status: 409 });
    await expect(confirm(approved, randomUUID(), stranger)).rejects.toMatchObject({ status: 404 });
    expect(await chats.readCurrent(stranger)).toBeNull();

    const requestId = randomUUID();
    const outcomes = await Promise.allSettled([
      confirm(approved, requestId), confirm(approved, requestId), confirm(approved),
    ]);
    const successes = outcomes.filter(({ status }) => status === "fulfilled").map(({ value }) => value);
    expect(successes.length).toBeGreaterThanOrEqual(1);
    expect(new Set(successes.map(({ id }) => id)).size).toBe(1);
    expect(outcomes.filter(({ status }) => status === "rejected").every(({ reason }) => reason.status === 409)).toBe(true);
    const [winner] = successes;
    const { rows: [{ request_id: committedRequestId }] } = await db.query(
      "SELECT request_id FROM deck_generation_jobs WHERE id = $1", [winner.id]
    );
    await expect(confirm(approved, committedRequestId)).resolves.toMatchObject({ id: winner.id });
    await jobs.processNextDeckJob();
    expect(llm.generateJson).toHaveBeenCalledTimes(3);
    expect(sidecar.exportDeck).toHaveBeenCalledTimes(1);
    const finished = await read();
    expect(finished.versionId).toBe(winner.id);
    expect(finished.turns.map((item) => item.job_id)).toEqual([null, winner.id]);
    expect(finished.jobs[0].events.filter(({ step }) => step === "export"))
      .toEqual([{ step: "export", status: "succeeded" }]);
    const saved = await jobs.getDeckJobForUser({ ...owner, jobId: winner.id });
    expect(saved).toMatchObject({ status: "succeeded", deck_title: "已核對的標題", image_model_key: null });
    expect(await jobs.getDeckJobForUser({ ...stranger, jobId: winner.id })).toBeNull();
    expect((await jobs.listDeckSlidePreviews({ jobId: winner.id })).map(({ title }) => title)).toEqual(outline.slides.map(({ title }) => title));
  });

  it("retains the original after a failed second repaint and restores a successful branch without re-export", async () => {
    const first = await confirm(await turn(plan));
    await jobs.processNextDeckJob();
    const original = await read();
    const [page] = (await jobs.listDeckSlidePreviews({ jobId: first.id }));
    const edited = await turn({ kind: "edit", reply: "更新本頁", operations: [
      { type: "revise", instruction: "更新人力數字", content: { title: "新版期初" } },
    ] }, { text: "修改這頁", selection: page.slide_id });
    const directJob = edited.jobs[0];
    expect(directJob.base_version_id).toBe(first.id);
    await jobs.processNextDeckJob();
    const newVersion = await read();
    expect(newVersion.versionId).toBe(directJob.id);
    const batch = await turn({ kind: "edit", reply: "重畫兩張", operations: [
      { type: "repaint", page: 2, instruction: "新圖一" }, { type: "repaint", page: 3, instruction: "新圖二" },
    ] });
    expect(batch.jobs).toHaveLength(2);
    images.generateDeckImages.mockImplementationOnce(async ({ onStored }) => {
      onStored("first.png");
      return { 2: ["first.png"] };
    });
    const failed = await confirm(batch);
    await jobs.processNextDeckJob();
    const retained = await read();
    expect(retained.versionId).toBe(newVersion.versionId);
    expect(retained.proposal.id).toBe(batch.proposal.id);
    expect(retained.jobs.find(({ id }) => id === failed.id)).toMatchObject({ status: "failed", error_message: expect.stringContaining("第 3 頁") });
    expect(storage.deleteGeneratedBlob).toHaveBeenCalledWith({ blobName: expect.stringContaining(failed.id) });
    expect(sidecar.exportDeck).toHaveBeenCalledTimes(2);

    await chats.updateChat({ ...owner, chatId, revision: retained.revision, versionId: original.versionId });
    expect((await read()).versionId).toBe(first.id);
    expect(sidecar.exportDeck).toHaveBeenCalledTimes(2);
    expect((await jobs.getDeckJobForUser({ ...owner, jobId: newVersion.versionId })).status).toBe("succeeded");
  });

  it("keeps an owned attachment through clarification without disclosing its upload ID", async () => {
    const upload = async (userId, hours) => {
      const id = randomUUID();
      await db.query(
        `INSERT INTO uploads (id, tenant_id, user_id, purpose, original_file_name, content_type,
           size_bytes, blob_name, status, expires_at)
         VALUES ($1, $2, $3, 'document', 'brief.txt', 'text/plain', 8, $4, 'ready', now() + make_interval(hours => $5))`,
        [id, owner.tenantId, userId, `fixtures/${id}`, hours]
      );
      return id;
    };
    for (const sourceUploadId of [await upload(stranger.userId, 1), await upload(owner.userId, -1)]) {
      await expect(chats.enqueueTurn({
        ...owner, chatId, revision: 0, requestId: randomUUID(), request: { sourceUploadId },
      })).rejects.toMatchObject({ status: 404 });
    }
    const sourceUploadId = await upload(owner.userId, 1);
    uploadStorage.downloadUploadBuffer.mockResolvedValue(Buffer.from("document"));
    documentParser.parseDocumentBuffer.mockResolvedValue({ kind: "text", text: "可信任的附件內容" });
    const question = await turn({ kind: "question", reply: "要向什麼對象簡報？" }, { sourceUploadId });
    expect(question.proposal).toBeNull();
    const draft = await turn(plan, { text: "改向採購部主管匯報" });
    const prompt = JSON.parse(llm.generateJson.mock.calls.at(-1)[0].userMessage);
    expect(prompt.material).toContain("可信任的附件內容");
    expect(prompt.text).toBe("改向採購部主管匯報");
    expect(draft.proposal.snapshot.fileName).toBe("brief.txt");
    expect(JSON.stringify(draft)).not.toContain(sourceUploadId);
  });

  it("lets the planner choose open settings once and locks only what the user stated", async () => {
    choice = { settings: { slideCount: 4, recipeId: "general", imageDensity: "key", styleId: "unknown" },
      requested: ["slideCount"], reason: "成本主題四頁即可" };
    const drafted = await turn({ ...plan, settings: {} }, { text: "做四頁的成本報告" });
    expect(drafted.proposal.snapshot).toMatchObject({
      settings: { slideCount: 4, recipeId: "general", imageDensity: "key" }, reason: "成本主題四頁即可", lockedFields: ["slideCount"],
    });
    expect(drafted.proposal.snapshot.settings.styleId).toBeUndefined();
    const renamed = await turn({ ...plan, settings: {} }, { text: "換一個標題" });
    expect(llm.generateJson.mock.calls.filter(([call]) => isChoice(call))).toHaveLength(1);
    expect(renamed.proposal.snapshot).toMatchObject({ reason: "成本主題四頁即可", lockedFields: ["slideCount"] });
  });

  it("respects explicit controls while letting a later instruction update the draft", async () => {
    const initial = await turn({ ...plan, settings: { ...plan.settings, imageDensity: "every" } },
      { settings: { slideCount: 4, imageDensity: "none" } });
    expect(initial.proposal.snapshot.settings).toMatchObject({ slideCount: 4, imageDensity: "none" });
    const revised = await turn({ ...plan, settings: { imageDensity: "key" } }, { text: "改成重點頁配圖" });
    expect(revised.proposal.snapshot.settings).toMatchObject({ slideCount: 4, imageDensity: "key" });
    expect(revised.proposal.snapshot.outline.slides.some(({ needs_image }) => needs_image)).toBe(true);
    const renamed = await turn({ ...plan, settings: {} }, { text: "換一個標題" });
    expect(renamed.proposal.snapshot.settings).toMatchObject({ slideCount: 4, imageDensity: "key" });
    expect(renamed.jobs).toEqual([]);
  });

  it("prevents a timed-out worker from publishing or deleting the winning attempt", async () => {
    const accepted = await confirm(await turn(plan));
    let enteredUpload;
    const atUpload = new Promise((resolve) => { enteredUpload = resolve; });
    let releaseUpload;
    storage.uploadGeneratedBlob.mockImplementationOnce(() => {
      enteredUpload();
      return new Promise((resolve) => { releaseUpload = resolve; });
    });
    const stale = jobs.processNextDeckJob();
    await atUpload;
    try {
      await db.query("UPDATE deck_generation_jobs SET locked_at = now() - interval '1 day' WHERE id = $1", [accepted.id]);
      await jobs.processNextDeckJob();
    } finally {
      releaseUpload();
      await stale;
    }
    expect((await read()).versionId).toBe(accepted.id);
    expect(await jobs.getDeckJobForUser({ ...owner, jobId: accepted.id })).toMatchObject({
      status: "succeeded",
      result_blob_name: expect.stringContaining("/attempt-2/"),
    });
    expect(storage.deleteGeneratedBlob).toHaveBeenCalledExactlyOnceWith({
      blobName: expect.stringContaining("/attempt-1/"),
    });
  });

  const useRealSidecar = () => {
    env.PPT_MASTER_SERVICE_URL = sidecarUrl;
    env.PPT_MASTER_SERVICE_KEY = env.PIXORA_DECK_TEST_SIDECAR_KEY;
    for (const key of ["getCatalog", "getFonts", "createDeck", "exportDeck", "deleteDeck"]) {
      sidecar[key].mockImplementation(realSidecar[key]);
    }
    author.authorDeck.mockImplementation(async ({ deckId, outline, retained }) => {
      const authored = [];
      for (const [index, slide] of outline.slides.entries()) {
        const svg = retained[slide.slideId] || `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" lang="en-US" data-pptx-page-role="${slide.page_role}">
          <rect width="1280" height="720" fill="#FFFFFF"/>
          <g id="heading" data-pptx-bounds="96 88 1088 100">
            <text x="96" y="143" font-family="DejaVu Sans, sans-serif" font-size="42" fill="#000000">${slide.title}</text>
          </g>
        </svg>`;
        await sidecar.writeSlide({ deckId, name: slideFileName(index), content: svg });
        authored.push({ slide, svg });
      }
      expect(await sidecar.checkDeck({ deckId })).toMatchObject({ passed: true });
      return { authored };
    });
  };

  const names = ["Kickoff", "Staffing", "Equipment", "Decision"];
  it.skipIf(!sidecarUrl)("exports native PowerPoint pages in the confirmed order through the real sidecar", async () => {
    useRealSidecar();
    const exportPlan = { ...plan, outline: { ...outline, slides: names.map((title) => ({ title })) } };
    const first = await confirm(await turn(exportPlan));
    await jobs.processNextDeckJob();
    expect((await read()).versionId).toBe(first.id);
    const changed = await confirm(await turn({ kind: "edit", reply: "設備優先", operations: [
      { type: "move", page: 3, afterPage: 1 },
    ] }));
    await jobs.processNextDeckJob();
    expect((await read()).versionId).toBe(changed.id);
    const packageOf = async (id) => {
      const artifact = storage.uploadGeneratedBlob.mock.calls.find(([{ blobName }]) => blobName.includes(id))[0];
      const zip = await JSZip.loadAsync(artifact.buffer);
      return Promise.all(names.map(async (_name, index) => {
        const xml = await zip.file(`ppt/slides/slide${index + 1}.xml`).async("string");
        expect(xml).toContain("<p:sp>");
        return names.find((name) => xml.includes(`>${name}<`));
      }));
    };
    expect(await packageOf(first.id)).toEqual(names);
    expect(await packageOf(changed.id)).toEqual(["Kickoff", "Equipment", "Staffing", "Decision"]);
  }, 45_000);

  it.skipIf(!sidecarUrl)("applies a real master on creation and restyle, then edits after the upload expires", async () => {
    useRealSidecar();
    const stored = new Map();
    storage.uploadGeneratedBlob.mockImplementation(async ({ blobName, buffer }) => stored.set(blobName, buffer));
    storage.downloadGeneratedBlob.mockImplementation(async ({ blobName }) => stored.get(blobName));
    const original = readFileSync(require.resolve("../../assets/2026_ppt_template_16.9.pptx"));
    const dark = await JSZip.loadAsync(original);
    const path = "ppt/slides/slide1.xml";
    dark.file(path, (await dark.file(path).async("string")).replace("<p:cSld>",
      '<p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="141E28"/></a:solidFill></p:bgPr></p:bg>'));
    uploadStorage.downloadUploadBuffer.mockResolvedValueOnce(original)
      .mockResolvedValueOnce(await dark.generateAsync({ type: "nodebuffer" }));
    const create = await turn({ ...plan, outline: { ...outline, slides: names.map((title) => ({ title })) } },
      { text: "做成本報告", templateUploadId: await uploadTemplate() });
    const first = await confirm(create);
    await jobs.processNextDeckJob();
    const checkVersion = async (id) => {
      const state = await read();
      expect(state.jobs[0].error_message).toBeNull();
      expect(state.versionId).toBe(id);
      const job = await jobs.getDeckJobForUser({ ...owner, jobId: id });
      expect(stored.get(job.assets["preview:1"]).subarray(0, 2)).toEqual(Buffer.from([255, 216]));
      const file = await JSZip.loadAsync(stored.get(job.result_blob_name));
      expect(await file.file("ppt/theme/theme1.xml").async("string")).toContain("5A004B");
      const cover = await file.file("ppt/slides/slide1.xml").async("string");
      expect(cover).toContain(id === first.id ? 'srgbClr val="000000"' : 'srgbClr val="FFFFFF"');
      expect(await file.file("ppt/slides/slide2.xml").async("string")).toContain(">Staffing<");
      expect(Object.keys(file.files).some((path) => path.startsWith("ppt/media/template-"))).toBe(true);
    };
    await checkVersion(first.id);
    llm.generateJson.mockClear();
    const change = await turn(null, { templateUploadId: await uploadTemplate() });
    expect(change.proposal.snapshot.kind).toBe("restyle");
    expect(change.versionId).toBe(first.id);
    const second = await confirm(change);
    await jobs.processNextDeckJob();
    await checkVersion(second.id);
    expect(llm.generateJson).not.toHaveBeenCalled();
    expect(author.generateDesignSystem).toHaveBeenCalledTimes(1);
    await db.query("UPDATE uploads SET expires_at = now() WHERE tenant_id = $1", [owner.tenantId]);
    const revision = await turn({ kind: "edit", reply: "調整第一頁", operations: [
      { type: "revise", page: 1, instruction: "更新標題", content: { title: "New intro" } },
    ] });
    await jobs.processNextDeckJob();
    await checkVersion(revision.jobs[0].id);
    expect(uploadStorage.downloadUploadBuffer).toHaveBeenCalledTimes(2);
    await chats.updateChat({ ...owner, chatId, revision: (await read()).revision, versionId: first.id });
    expect((await read()).versionId).toBe(first.id);
  }, 120_000);
});
