const { randomUUID } = require("node:crypto");
const { DECK_MIN_SLIDES, DECK_MAX_SLIDES, normalizeOutline, applyImagePolicy } = require("./deckContract");
const { DECK_RECIPE_IDS, buildRecipePlan } = require("./deckRecipes");

const TEMPLATE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SETTINGS = ["slideCount", "imageDensity", "recipeId", "styleId", "layoutId", "purpose", "audience", "outcome"];
/** Settings an outline cannot be drafted without; the planner chooses whichever the user left open. */
const CORE_SETTINGS = ["slideCount", "imageDensity", "recipeId"];

class DeckChatError extends Error {
  constructor(message, code = "invalid_deck_plan", status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const invalid = (message) => { throw new DeckChatError(message); };
const checkCount = (count) => {
  if (!Number.isInteger(count) || count < DECK_MIN_SLIDES || count > DECK_MAX_SLIDES) {
    invalid(`簡報須包含 ${DECK_MIN_SLIDES}–${DECK_MAX_SLIDES} 頁`);
  }
};

/** Merges setting patches, later ones winning, and validates every value that is set. */
const mergeSettings = (...patches) => {
  const settings = {};
  for (const patch of patches) {
    for (const key of SETTINGS) {
      if (patch && Object.hasOwn(patch, key)) settings[key] = patch[key];
    }
  }
  if (settings.slideCount != null) checkCount(settings.slideCount);
  if (settings.imageDensity != null && !["none", "key", "every"].includes(settings.imageDensity)) invalid("不支援的配圖密度");
  if (settings.recipeId != null && !DECK_RECIPE_IDS.includes(settings.recipeId)) invalid("不支援的簡報用途");
  for (const key of ["styleId", "layoutId"]) {
    const value = settings[key];
    if (value != null && (typeof value !== "string" || !TEMPLATE_ID.test(value))) {
      invalid("不支援的模板");
    }
  }
  for (const key of ["purpose", "audience", "outcome"]) {
    const value = settings[key];
    if (value != null && (typeof value !== "string" || value.trim().length > 200)) {
      invalid("簡報設定每欄最多 200 字");
    }
    if (typeof value === "string") settings[key] = value.replace(/\s+/g, " ").trim();
  }
  return settings;
};

/**
 * The outline model may only reference pages the research actually found, or
 * keep a reference an existing page already had, and only pictures the source
 * document actually contains. Anything else is model invention and is
 * dropped, so the page is illustrated from its brief alone.
 */
const keepKnownImages = (slide, referenceUrls, sourceImages = new Set()) => ({
  ...slide,
  ...(slide.image_reference_url && !referenceUrls.has(slide.image_reference_url) &&
    { image_reference_url: "", image_reference_use: "" }),
  ...(slide.source_image && !sourceImages.has(slide.source_image) && { source_image: "" }),
});

const buildOutlineSnapshot = ({
  raw, settings, previous, sourceUploadId, fileName, referenceUrls = new Set(), sourceImages = new Set(),
}) => {
  if (typeof raw?.title !== "string" || !raw.title.trim() || raw.title.length > 200 ||
      !Array.isArray(raw.slides) || raw.slides.length !== settings.slideCount ||
      raw.slides.some((slide) => typeof slide?.title !== "string" || !slide.title.trim())) {
    invalid("大綱不完整或不符合指定頁數，請調整後再試");
  }
  const allowed = new Set(previous?.slides.map((slide) => slide.slideId));
  const used = new Set();
  const normalized = normalizeOutline(raw, {
    slideCount: settings.slideCount,
    spine: previous ? undefined : buildRecipePlan(settings.recipeId, settings.slideCount),
  });
  const { outline } = applyImagePolicy({ outline: normalized, density: settings.imageDensity });
  outline.slides = outline.slides.map((slide, index) => {
    const candidate = raw.slides[index].slideId;
    const slideId = allowed.has(candidate) && !used.has(candidate) ? candidate : randomUUID();
    used.add(slideId);
    return { ...keepKnownImages(slide, referenceUrls, sourceImages), slideId };
  });
  return { kind: "generate", outline, settings, sourceUploadId, fileName };
};

const buildEditSnapshot = ({ base, operations, selection, summary, referenceIds = [], referenceUrls = new Set() }) => {
  if (!Array.isArray(operations) || !operations.length || operations.length > DECK_MAX_SLIDES) {
    invalid("請指定要修改的頁面與內容");
  }
  const original = base.outline.slides;
  const byId = new Map(original.map((slide) => [slide.slideId, slide]));
  const resolve = (number, fallback) => {
    if (number == null && (fallback == null || byId.has(fallback))) return fallback;
    if (Number.isInteger(number) && number >= 1 && number <= original.length) {
      return original[number - 1].slideId;
    }
    return invalid("找不到指定頁面，請確認原始頁碼");
  };
  const actions = [];
  const placements = new Map();
  const revisions = new Map();
  const repaints = new Set();
  const deleted = new Set();
  const position = (afterPage) => {
    if (afterPage === 0) return null;
    if (afterPage == null) invalid("請指定放在哪一頁之後");
    return resolve(afterPage);
  };
  for (const action of operations) {
    const { type, page, afterPage, instruction, content } = action || {};
    if (!["revise", "redo", "repaint", "insert", "delete", "move"].includes(type)) {
      invalid("不支援的簡報操作");
    }
    if (type === "insert") {
      const anchor = position(afterPage);
      if (typeof content?.title !== "string" || !content.title.trim()) {
        invalid("請指定新增頁的相鄰頁面與內容");
      }
      const slideId = randomUUID();
      const added = normalizeOutline({ title: base.outline.title, slides: [{ ...content, page_role: content.page_role || "content" }] });
      const density = base.settings.imageDensity === "every" || (base.settings.imageDensity === "key" && content.needs_image)
        ? "every" : "none";
      const [slide] = applyImagePolicy({ outline: added, density }).outline.slides;
      byId.set(slideId, { ...keepKnownImages(slide, referenceUrls), slideId });
      placements.set(slideId, anchor);
      actions.push({ slideId, type, anchor });
      continue;
    }
    const slideId = resolve(page, selection);
    if (!slideId || deleted.has(slideId)) invalid("請確認要修改的頁面");
    if (type === "delete") {
      if (placements.has(slideId) || revisions.has(slideId) || repaints.has(slideId)) invalid("同一頁不能同時刪除與修改或移動");
      deleted.add(slideId);
      actions.push({ slideId, type });
    } else if (type === "move") {
      const anchor = position(afterPage);
      if (placements.has(slideId) || anchor === slideId) invalid("移動位置有衝突");
      placements.set(slideId, anchor);
      actions.push({ slideId, type, anchor });
    } else {
      if (typeof instruction !== "string" || !instruction.trim() || instruction.length > 2000) {
        invalid("請提供頁面修改內容");
      }
      if (type === "repaint") {
        if (repaints.has(slideId)) invalid("同一頁只能指定一次重畫");
        repaints.add(slideId);
        /**
         * A repaint is an AI drawing. It cannot reuse a document picture, and
         * redrawing a real product or place from its photo is what the original
         * image is for, so both sources give way to the instruction.
         */
        const slide = byId.get(slideId);
        byId.set(slideId, { ...slide, source_image: "",
          ...(slide.image_reference_use === "original" && { image_reference_url: "", image_reference_use: "" }) });
      } else {
        if (revisions.has(slideId)) invalid("同一頁的修改請合併描述");
        revisions.set(slideId, instruction.trim());
        if (content && typeof content === "object" && !Array.isArray(content)) {
          const slide = byId.get(slideId);
          const [updated] = normalizeOutline({ slides: [{ ...slide, ...content,
            title: typeof content.title === "string" && content.title.trim() ? content.title : slide.title,
            page_role: slide.page_role, needs_image: slide.needs_image, image_prompt: slide.image_prompt,
            image_reference_url: slide.image_reference_url, image_reference_use: slide.image_reference_use,
            source_image: slide.source_image }] }).slides;
          byId.set(slideId, { ...updated, slideId });
        }
      }
      actions.push({ slideId, type, instruction: instruction.trim() });
    }
  }
  const children = new Map();
  for (const [slideId, anchor] of placements) {
    if (deleted.has(anchor)) invalid("不能移到被刪除的頁面旁");
    children.set(anchor, [...(children.get(anchor) || []), slideId]);
  }
  const slides = [];
  const append = (slideId) => {
    if (slideId) slides.push(byId.get(slideId));
    for (const child of children.get(slideId) || []) append(child);
  };
  append(null);
  for (const { slideId } of original) {
    if (!placements.has(slideId) && !deleted.has(slideId)) append(slideId);
  }
  if (slides.length !== byId.size - deleted.size) invalid("有互相依賴的移動位置，請指定固定參照頁");
  checkCount(slides.length);
  const structural = placements.size > 0 || deleted.size > 0;
  if (structural) {
    const originalNumbers = new Map(original.map(({ slideId }, index) => [slideId, index + 1]));
    const referenced = new Set(referenceIds);
    for (const slide of slides) {
      const old = originalNumbers.get(slide.slideId);
      if (old == null) continue;
      const prior = original[old - 1];
      const text = [prior.title, ...prior.key_points].join(" ");
      const pageReference = /第\s*\d+\s*[頁页]|\b(?:page|slide)\s+\d+\b/i.test(text);
      if (prior.page_role !== "toc" && !pageReference && !referenced.has(slide.slideId)) continue;
      actions.push({ slideId: slide.slideId, type: "reference", instruction:
        "依套用後頁序更新目錄、頁碼或跨頁參照；除此之外保留本頁內容與設計。" });
    }
  }
  const outline = { ...base.outline, slides: slides.map((slide, i) => ({ ...slide, slide_number: i + 1 })) };
  return {
    kind: "edit",
    outline,
    settings: { ...base.settings, slideCount: slides.length },
    lockedSettings: { ...base.lockedSettings, slideCount: slides.length },
    sourceUploadId: base.sourceUploadId,
    fileName: base.fileName,
    template: base.template,
    changes: actions,
    summary,
    needsConfirmation: structural || new Set(actions.map(({ slideId }) => slideId)).size !== 1,
    before: original.map(({ slideId, title }) => ({ slideId, title })),
  };
};

module.exports = { DeckChatError, UUID, SETTINGS, CORE_SETTINGS, mergeSettings, buildOutlineSnapshot, buildEditSnapshot };
