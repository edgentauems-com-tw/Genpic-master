import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const storage = require("../uploadStorage");
const parser = require("../documentParser");
const pptMaster = require("../pptMasterClient");
const policy = require("../modelPolicy");
storage.downloadUploadBuffer = vi.fn();
parser.parseDocumentBuffer = vi.fn();
pptMaster.convertSource = vi.fn();
policy.ensureModelPolicy = vi.fn();

const { admitDeckJob, extractSource } = require("../deckJobs");
const sourceUpload = { original_file_name: "brief.pdf", content_type: "application/pdf", blob_name: "owned-blob" };
const chat = { id: "chat", tenant_id: "tenant", user_id: "user", version_id: null };
const query = vi.fn();
const admit = (needsImage) => admitDeckJob({ query }, {
  chat, requestId: "request",
  proposal: {
    id: "proposal",
    snapshot: {
      kind: "generate",
      outline: { slides: [{ title: "Exact approved page", needs_image: needsImage }] },
      settings: { imageDensity: "key", recipeId: "general" },
    },
  },
});

describe("deck job input", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    query.mockResolvedValue({ rows: [{ id: "job" }] });
    policy.ensureModelPolicy.mockResolvedValue({ defaultModel: "tenant-model" });
    storage.downloadUploadBuffer.mockResolvedValue(Buffer.from("document"));
  });

  it("pins the tenant model and stores the exact server-approved outline", async () => {
    await expect(admit(true)).resolves.toEqual({ id: "job" });
    expect(policy.ensureModelPolicy).toHaveBeenCalledExactlyOnceWith("tenant", { query });
    expect(query.mock.calls[0][1]).toMatchObject([
      "tenant", "user", "chat", null, "proposal", "request", {
        outline: { slides: [{ title: "Exact approved page" }] },
      }, "topic", null, 1, "key", "general", "tenant-model",
    ]);
  });

  it("does not consult image policy for image-free decks", async () => {
    await admit(false);
    expect(policy.ensureModelPolicy).not.toHaveBeenCalled();
    expect(query.mock.calls[0][1].at(-1)).toBeNull();
  });

  it("does not admit a deck if policy lookup fails", async () => {
    policy.ensureModelPolicy.mockRejectedValue(new Error("policy unavailable"));
    await expect(admit(true)).rejects.toThrow("policy unavailable");
    expect(query).not.toHaveBeenCalled();
  });

  it("converts picture-bearing documents with ppt-master so their pictures stay available", async () => {
    const images = [{ name: "source-01.png", contentType: "image/png", width: 640, height: 400, data: "AA==" }];
    pptMaster.convertSource.mockResolvedValue({ markdown: "![圖](source-01.png)", images });
    await expect(extractSource({ sourceUpload })).resolves.toEqual({ markdown: "![圖](source-01.png)", images });
    expect(storage.downloadUploadBuffer).toHaveBeenCalledExactlyOnceWith(sourceUpload);
    expect(pptMaster.convertSource).toHaveBeenCalledExactlyOnceWith({
      fileName: "brief.pdf", buffer: Buffer.from("document"), contentType: "application/pdf",
    });
    expect(parser.parseDocumentBuffer).not.toHaveBeenCalled();
  });

  it("reads picture-free formats with AnyDoc", async () => {
    const sheet = { original_file_name: "data.xlsx", content_type: "", blob_name: "owned-blob" };
    parser.parseDocumentBuffer.mockResolvedValue({ kind: "text", text: "trusted markdown" });
    await expect(extractSource({ sourceUpload: sheet })).resolves.toEqual({ markdown: "trusted markdown", images: [] });
    expect(parser.parseDocumentBuffer).toHaveBeenCalledExactlyOnceWith({
      buffer: Buffer.from("document"), fileName: "data.xlsx",
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    expect(pptMaster.convertSource).not.toHaveBeenCalled();
  });
});
