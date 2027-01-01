import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const imageModels = require("../imageModels");
const imageProviders = require("../imageProviders");
const blobStorage = require("../blobStorage");
const pptMaster = require("../pptMasterClient");
const webReference = require("../webReferenceImage");
const { ImageModelError } = require("../imageModelConfig");
imageModels.resolveImageModel = vi.fn();
imageProviders.renderImage = vi.fn();
blobStorage.uploadGeneratedBlob = vi.fn();
pptMaster.writeImage = vi.fn();
webReference.fetchWebReferenceImage = vi.fn();

const {
  buildIllustrationPrompt,
  deckImageBlobName,
  generateDeckImages,
} = require("../deckImages");
const { DeckChatError } = require("../deckChatPlan");

const CONFIG = {
  modelKey: "gpt-image-2.5-flare",
  label: "Flare",
  apiType: "azure-openai-images-v1",
  endpoint: "https://flare.openai.azure.com/openai/v1",
  deploymentName: "flare-deployment",
  apiKey: "test-only-secret",
  supportedQualities: ["medium", "max", "auto"],
  defaultQuality: "auto",
};

const slide = (overrides = {}) => ({
  slide_number: 1,
  page_role: "cover",
  title: "封面",
  key_points: [],
  needs_image: true,
  image_role: "background",
  image_prompt: "a lighthouse at dawn",
  ...overrides,
});

describe("buildIllustrationPrompt", () => {
  it("carries the deck art direction so every picture shares one look", () => {
    const prompt = buildIllustrationPrompt({
      slide: slide(),
      artDirection: "muted editorial palette, soft grain",
    });

    expect(prompt).toContain("a lighthouse at dawn");
    expect(prompt).toContain("muted editorial palette, soft grain");
  });

  it("describes the layout role the picture has to play", () => {
    const artDirection = "muted editorial palette";

    expect(
      buildIllustrationPrompt({ slide: slide({ image_role: "background" }), artDirection })
    ).toContain("Full-bleed background");
    expect(
      buildIllustrationPrompt({ slide: slide({ image_role: "hero" }), artDirection })
    ).toContain("half of the slide");
    expect(
      buildIllustrationPrompt({ slide: slide({ image_role: "accent" }), artDirection })
    ).toContain("supporting accent");
  });

  it("falls back to the accent role and survives a missing art direction", () => {
    const prompt = buildIllustrationPrompt({ slide: slide({ image_role: "mural" }) });

    expect(prompt).toContain("supporting accent");
    expect(prompt).not.toContain("\n\n");
  });

  it("demands a crop-safe composition and no baked-in text", () => {
    const prompt = buildIllustrationPrompt({ slide: slide() });

    expect(prompt).toContain("safe margins");
    expect(prompt).toContain("Do not include text");
    expect(prompt).toContain("logos");
    expect(prompt).not.toContain("Reference image");
  });

  it("redraws only a fictional reference and allows its mark", () => {
    const prompt = buildIllustrationPrompt({
      slide: slide({ image_reference_url: "https://example.com/mascot", image_reference_use: "redraw" }),
    });

    expect(prompt).toContain("Reference image: Treat input image 1");
    expect(prompt).toContain("except a logo or mark that appears in the reference image");
  });
});

describe("deckImageBlobName", () => {
  it("keeps deck illustrations under their job prefix", () => {
    expect(deckImageBlobName({ jobId: "job-1", name: "slide_01.png" })).toBe(
      "decks/job-1/images/slide_01.png"
    );
  });
});

describe("generateDeckImages", () => {
  const outlineOf = (slides) => ({ title: "AI 策略", art_direction: "", slides });
  const generate = (input) => generateDeckImages({
    imageName: (page, suffix) => `slide_${String(page.slide_number).padStart(2, "0")}.${suffix}`,
    onStored: vi.fn(),
    ...input,
  });

  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    imageModels.resolveImageModel.mockResolvedValue(CONFIG);
    imageProviders.renderImage.mockResolvedValue({
      buffer: Buffer.from("image"), contentType: "image/png",
    });
    blobStorage.uploadGeneratedBlob.mockResolvedValue({});
    pptMaster.writeImage.mockResolvedValue({});
  });

  afterEach(() => vi.restoreAllMocks());

  it("reports the user's choice instead of claiming the deck needs no images", async () => {
    const events = [];

    const images = await generate({
      deckId: "deck",
      jobId: "job",
      outline: outlineOf([
        slide({ needs_image: false, image_prompt: "" }),
        slide({ slide_number: 2, needs_image: false, image_prompt: "" }),
      ]),
      tenantId: "tenant",
      modelKey: null,
      onProgress: async (event) => events.push(event),
    });

    expect(images).toEqual({});
    expect(imageModels.resolveImageModel).not.toHaveBeenCalled();
    expect(imageProviders.renderImage).not.toHaveBeenCalled();
    expect(events).toEqual([
      {
        step: "images",
        status: "skipped",
        detail: "依設定不產生配圖，全部頁面以純版面呈現",
      },
    ]);
  });

  describe("when the saved model has no configuration", () => {
    it("records a failed step and lets authoring continue without pictures", async () => {
      const events = [];
      imageModels.resolveImageModel.mockRejectedValue(
        new ImageModelError("not configured", "image_model_not_configured", 503)
      );

      const images = await generate({
        deckId: "deck",
        jobId: "job",
        outline: outlineOf([slide(), slide({ slide_number: 2 })]),
        tenantId: "tenant",
        modelKey: "gpt-image-2",
        onProgress: async (event) => events.push(event),
      });

      expect(images).toEqual({});
      expect(imageModels.resolveImageModel).toHaveBeenCalledExactlyOnceWith({
        tenantId: "tenant", modelKey: "gpt-image-2",
      });
      expect(imageProviders.renderImage).not.toHaveBeenCalled();
      expect(events).toEqual([
        {
          step: "images",
          status: "failed",
          detail: "圖片生成模型 gpt-image-2 尚未設定，2 頁改以純版面呈現",
        },
      ]);
    });
  });

  it.each([
    ["crypto", new ImageModelError("test-only-secret", "secret_decryption_failed", 500)],
    ["database", new Error("test-only-secret")],
  ])("reports %s lookup failures distinctly without leaking config", async (_label, error) => {
    imageModels.resolveImageModel.mockRejectedValue(error);
    const events = [];
    const images = await generate({
      deckId: "deck", jobId: "job", tenantId: "tenant", modelKey: CONFIG.modelKey,
      outline: outlineOf([slide()]), onProgress: async (event) => events.push(event),
    });
    expect(images).toEqual({});
    expect(events).toEqual([expect.objectContaining({
      step: "images", status: "failed", detail: expect.stringContaining("設定讀取失敗"),
    })]);
    expect(JSON.stringify([events, console.warn.mock.calls])).not.toContain("test-only-secret");
    expect(imageProviders.renderImage).not.toHaveBeenCalled();
  });

  it("resolves Flare once for the entire phase and passes that exact config to every image", async () => {
    const images = await generate({
      deckId: "deck", jobId: "job", tenantId: "tenant", modelKey: CONFIG.modelKey,
      outline: outlineOf([slide(), slide({ slide_number: 2 }), slide({ slide_number: 3 })]),
    });
    expect(imageModels.resolveImageModel).toHaveBeenCalledExactlyOnceWith({
      tenantId: "tenant", modelKey: CONFIG.modelKey,
    });
    expect(imageProviders.renderImage).toHaveBeenCalledTimes(3);
    for (const [request] of imageProviders.renderImage.mock.calls) {
      expect(request.config).toBe(CONFIG);
      expect(request.aspectRatio).toBe("16:9");
    }
    expect(images).toEqual({
      1: ["slide_01.png"], 2: ["slide_02.png"], 3: ["slide_03.png"],
    });
    expect(pptMaster.writeImage).toHaveBeenCalledTimes(3);
    expect(blobStorage.uploadGeneratedBlob).toHaveBeenCalledTimes(3);
  });

  it("records rendering failure per slide without falling back to another model", async () => {
    imageProviders.renderImage.mockRejectedValueOnce(new Error("test-only-secret"));
    const events = [];
    const images = await generate({
      deckId: "deck", jobId: "job", tenantId: "tenant", modelKey: CONFIG.modelKey,
      outline: outlineOf([slide(), slide({ slide_number: 2 })]),
      onProgress: async (event) => events.push(event),
    });
    expect(images).toEqual({ 2: ["slide_02.png"] });
    expect(events).toContainEqual(expect.objectContaining({
      step: "images", status: "failed", slideNumber: 1,
    }));
    expect(imageModels.resolveImageModel).toHaveBeenCalledTimes(1);
    expect(imageProviders.renderImage).toHaveBeenCalledTimes(2);
    expect(JSON.stringify([events, console.warn.mock.calls])).not.toContain("test-only-secret");
  });

  it("redraws a fictional reference from its source image and reports an unusable source", async () => {
    const reference = Buffer.from("reference");
    webReference.fetchWebReferenceImage
      .mockResolvedValueOnce(reference)
      .mockRejectedValueOnce(new webReference.WebReferenceImageError("無法從 example.org 取得參考圖片：網頁沒有代表圖"));
    const events = [];
    const images = await generate({
      deckId: "deck", jobId: "job", tenantId: "tenant", modelKey: CONFIG.modelKey,
      outline: outlineOf([
        slide({ image_reference_url: "https://example.com/mascot", image_reference_use: "redraw" }),
        slide({ slide_number: 2, image_reference_url: "https://example.org/page", image_reference_use: "redraw" }),
        slide({ slide_number: 3 }),
      ]),
      onProgress: async (event) => events.push(event),
    });

    expect(images).toEqual({ 1: ["slide_01.png"], 3: ["slide_03.png"] });
    expect(webReference.fetchWebReferenceImage.mock.calls.map(([request]) => request.pageUrl))
      .toEqual(["https://example.com/mascot", "https://example.org/page"]);
    const requests = imageProviders.renderImage.mock.calls.map(([request]) => request);
    expect(requests.map((request) => request.referenceImage)).toEqual([reference, undefined]);
    expect(events).toContainEqual(expect.objectContaining({
      status: "failed", slideNumber: 2,
      detail: "第 2 頁無法從 example.org 取得參考圖片：網頁沒有代表圖，改以純版面呈現",
    }));
  });

  it("places a real subject's original image with its credit and a document picture as-is", async () => {
    const original = Buffer.from("original");
    webReference.fetchWebReferenceImage.mockResolvedValueOnce(original);
    const loadSourceImages = vi.fn().mockResolvedValue(new Map([
      ["source-01.jpg", { buffer: Buffer.from("document"), contentType: "image/jpeg" }],
    ]));
    const images = await generate({
      deckId: "deck", jobId: "job", tenantId: "tenant", modelKey: CONFIG.modelKey, loadSourceImages,
      outline: outlineOf([
        slide({ image_reference_url: "https://www.example.com/product", image_reference_use: "original" }),
        slide({ slide_number: 2, source_image: "source-01.jpg" }),
      ]),
    });

    expect(images).toEqual({ 1: ["slide_01.webp"], 2: ["slide_02.jpg"] });
    expect(imageProviders.renderImage).not.toHaveBeenCalled();
    expect(imageModels.resolveImageModel).not.toHaveBeenCalled();
    expect(loadSourceImages).toHaveBeenCalledTimes(1);
    expect(pptMaster.writeImage).toHaveBeenCalledWith(expect.objectContaining({
      name: "slide_01.webp", buffer: original, credit: "example.com", sourceUrl: "https://www.example.com/product",
    }));
    expect(pptMaster.writeImage).toHaveBeenCalledWith(expect.objectContaining({
      name: "slide_02.jpg", contentType: "image/jpeg", credit: "",
    }));
  });

  it("reports a document picture that can no longer be loaded", async () => {
    const events = [];
    const images = await generate({
      deckId: "deck", jobId: "job", tenantId: "tenant", modelKey: CONFIG.modelKey,
      loadSourceImages: vi.fn().mockRejectedValue(new DeckChatError("參考文件已過期，無法放入文件中的圖片")),
      outline: outlineOf([slide({ source_image: "source-01.png" })]),
      onProgress: async (event) => events.push(event),
    });

    expect(images).toEqual({});
    expect(events).toContainEqual(expect.objectContaining({
      status: "failed", slideNumber: 1,
      detail: "第 1 頁參考文件已過期，無法放入文件中的圖片，改以純版面呈現",
    }));
  });
});
