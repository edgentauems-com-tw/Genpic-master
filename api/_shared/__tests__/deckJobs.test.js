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

const { admitDeckJob, extractSourceMarkdown } = require("../deckJobs");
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

  it("extracts the bytes and metadata from the resolved owned upload", async () => {
    parser.parseDocumentBuffer.mockResolvedValue({ kind: "text", text: "trusted markdown" });
    await expect(extractSourceMarkdown({ sourceUpload })).resolves.toBe("trusted markdown");
    expect(storage.downloadUploadBuffer).toHaveBeenCalledExactlyOnceWith(sourceUpload);
    expect(parser.parseDocumentBuffer).toHaveBeenCalledExactlyOnceWith({
      buffer: Buffer.from("document"), fileName: "brief.pdf", mimeType: "application/pdf",
    });
    expect(pptMaster.convertSource).not.toHaveBeenCalled();
  });
});
