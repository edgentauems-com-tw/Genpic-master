const { uploadGeneratedBlob } = require("./blobStorage");
const { mapWithConcurrency } = require("./concurrency");
const { renderImage } = require("./imageProviders");
const { resolveImageModel } = require("./imageModels");
const pptMaster = require("./pptMasterClient");
const { WebReferenceImageError, fetchWebReferenceImage } = require("./webReferenceImage");
const { imageCredit } = require("./deckContract");
const { DeckChatError } = require("./deckChatPlan");

const MIME_SUFFIXES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

/** Keep image-provider fan-out small to limit rate pressure. */
const CONCURRENCY = 2;

/** Blob copy of a deck illustration, used to inline images into slide previews. */
const deckImageBlobName = ({ jobId, name }) => `decks/${jobId}/images/${name}`;

const ROLE_DIRECTION = {
  background:
    "Full-bleed background behind slide text. Use very low contrast, generous negative space, and no focal point in the centre.",
  hero: "Main visual occupying about half of the slide. Show one clear subject and weight the composition to one side so the other side remains usable for text.",
  accent: "Small supporting accent. Show one simple subject with an uncluttered silhouette and ample surrounding space.",
};

/**
 * The provider renders a 3:2 frame that the slide crops with
 * `preserveAspectRatio="slice"`, so anything that matters has to survive
 * losing the outer edges.
 *
 * Only a `redraw` reference reaches this prompt: a fictional character or an
 * illustration may appear as it does in the reference image. Real products,
 * places and marks are placed from their original image instead.
 */
const buildIllustrationPrompt = ({ slide, artDirection }) => {
  const redraw = slide.image_reference_use === "redraw" && slide.image_reference_url;
  return [
    "Deliverable: Create one clean, professional presentation illustration, not a complete slide or a stock-photo collage.",
    `Content: ${slide.image_prompt}`,
    redraw
      ? "Reference image: Treat input image 1 as the visual reference for the character, mark, or illustration this page shows. Preserve its identity, shapes, proportions, and colors. Do not copy unrelated text, watermarks, or background elements."
      : "",
    `Slide role: ${ROLE_DIRECTION[slide.image_role] || ROLE_DIRECTION.accent}`,
    artDirection ? `Visual style: ${artDirection}` : "",
    "Canvas and crop: Compose for a wide frame. Keep every important subject within generous safe margins because the outer edges may be cropped.",
    redraw
      ? "Constraints: Do not include text, labels, titles, letters, numbers, charts, or watermarks, except a logo or mark that appears in the reference image. Do not invent factual data or citations."
      : "Constraints: Do not include text, labels, titles, letters, numbers, charts, logos, or watermarks. Do not invent factual data or citations.",
  ]
    .filter(Boolean)
    .join("\n");
};

/**
 * Supply each illustrated page its picture and upload it into the deck
 * workspace, so slide authoring can reference `../images/<name>`.
 *
 * A page takes, in order: a picture from the source document, the original
 * image of a real subject found on the web (placed as-is with a credit the
 * quality gate enforces), or an AI illustration, which may redraw a fictional
 * reference.
 *
 * A failed picture must not fail the whole deck: the slide is simply authored
 * without an image, and the reason is reported as a failed step event so the
 * user can see which page lost its picture.
 *
 * `artDirection` comes from the deck design system rather than the outline, so
 * illustrations and page layouts are governed by one description of the deck's
 * visual language instead of two that can drift apart.
 */
const generateDeckImages = async ({
  deckId,
  jobId,
  outline,
  artDirection,
  tenantId,
  modelKey,
  loadSourceImages,
  onProgress,
  imageName,
  onStored,
}) => {
  const wanted = outline.slides.filter(
    (slide) => slide.needs_image && slide.image_prompt
  );
  if (wanted.length === 0) {
    await onProgress?.({
      step: "images",
      status: "skipped",
      detail: "依設定不產生配圖，全部頁面以純版面呈現",
    });
    return {};
  }

  const drawn = wanted.filter((slide) => !slide.source_image && imageCredit(slide) === "");
  let config = null;
  let configFailure = "";
  if (drawn.length) {
    try {
      config = await resolveImageModel({ tenantId, modelKey });
    } catch (error) {
      console.warn("[deck-jobs] Illustration configuration failed:", {
        jobId,
        modelKey,
        code: error.code,
      });
      const reason = error.code === "image_model_not_configured"
        ? "尚未設定"
        : "設定讀取失敗";
      configFailure = `圖片生成模型 ${modelKey || "未指定"} ${reason}`;
      await onProgress?.({
        step: "images",
        status: "failed",
        detail: `${configFailure}，${drawn.length} 頁改以純版面呈現`,
      });
    }
  }
  const pictured = config ? wanted : wanted.filter((slide) => !drawn.includes(slide));
  if (pictured.length === 0) return {};

  await onProgress?.({
    step: "images",
    detail: config ? `以 ${modelKey} 準備 ${pictured.length} 張配圖` : `準備 ${pictured.length} 張配圖`,
    current: 0,
    total: outline.slides.length,
  });

  let sourceImages;
  const sourceImage = async (name) => {
    sourceImages ??= loadSourceImages();
    const image = (await sourceImages).get(name);
    if (!image) throw new DeckChatError(`找不到文件中的圖片 ${name}`);
    return image;
  };

  const picture = async (slide) => {
    if (slide.source_image) return sourceImage(slide.source_image);
    const reference = slide.image_reference_url
      ? await fetchWebReferenceImage({ pageUrl: slide.image_reference_url })
      : undefined;
    if (imageCredit(slide)) return { buffer: reference, contentType: "image/webp" };
    return renderImage({
      config,
      prompt: buildIllustrationPrompt({ slide, artDirection }),
      aspectRatio: "16:9",
      referenceImage: reference,
    });
  };

  const imagesBySlide = {};
  let completed = 0;
  let failed = 0;

  await mapWithConcurrency(pictured, CONCURRENCY, async (slide) => {
    await onProgress?.({
      step: "images",
      slideNumber: slide.slide_number,
      detail: `準備第 ${slide.slide_number} 頁配圖`,
    });

    try {
      const { buffer, contentType } = await picture(slide);
      const suffix = MIME_SUFFIXES[contentType] || "png";
      const name = imageName(slide, suffix);

      /**
       * The sidecar workspace is deleted once the deck is exported, but the
       * preview endpoint still has to inline this image. Keep a copy in Blob
       * Storage; failing to do so only costs the preview its illustration.
       */
      await uploadGeneratedBlob({
        blobName: deckImageBlobName({ jobId, name }),
        buffer,
        contentType,
      });
      onStored(name);
      await pptMaster.writeImage({
        deckId, name, buffer, contentType,
        credit: imageCredit(slide), sourceUrl: slide.image_reference_url,
      });

      imagesBySlide[slide.slide_number] = [name];
      completed += 1;
      await onProgress?.({
        step: "images",
        status: "succeeded",
        slideNumber: slide.slide_number,
        detail: `第 ${slide.slide_number} 頁配圖完成`,
        current: completed,
      });
    } catch (imageError) {
      failed += 1;
      completed += 1;
      console.warn("[deck-jobs] Picture failed, authoring slide without it:", {
        slide: slide.slide_number,
        modelKey,
        code: imageError.code,
      });
      await onProgress?.({
        step: "images",
        status: "failed",
        slideNumber: slide.slide_number,
        detail: imageError instanceof WebReferenceImageError || imageError instanceof DeckChatError
          ? `第 ${slide.slide_number} 頁${imageError.message}，改以純版面呈現`
          : `第 ${slide.slide_number} 頁配圖失敗，改以純版面呈現`,
        current: completed,
      });
    }
  });

  await onProgress?.({
    step: "images",
    status: "succeeded",
    detail:
      failed > 0
        ? `完成 ${pictured.length - failed}／${pictured.length} 張配圖，${failed} 張改以純版面呈現`
        : `完成 ${pictured.length} 張配圖`,
  });

  return imagesBySlide;
};

module.exports = {
  buildIllustrationPrompt,
  deckImageBlobName,
  generateDeckImages,
};
