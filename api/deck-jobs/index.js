const { corsHeaders, ok, error, options } = require("../_shared/http");
const { requireAuth } = require("../_shared/auth");
const { rateLimit } = require("../_shared/rateLimit");
const { resolveIdentity } = require("../_shared/identity");
const {
  createDeckJob,
  getDeckJobForUser,
  getDeckSlidePreview,
  listDeckJobEvents,
  listDeckSlidePreviews,
} = require("../_shared/deckJobs");
const { downloadGeneratedBlob } = require("../_shared/blobStorage");
const { deckImageBlobName } = require("../_shared/deckImages");
const { inlineSlideImages } = require("../_shared/deckPreview");
const { isConfigured, PPTX_CONTENT_TYPE } = require("../_shared/pptMasterClient");
const { UUID, DeckChatError } = require("../_shared/deckChatPlan");

const IMAGE_CONTENT_TYPES = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

const isUuid = (value) => typeof value === "string" && UUID.test(value);

const buildJobBody = (job, events = [], slides = []) => {
  const body = {
    jobId: job.id,
    status: job.status,
    inputKind: job.input_kind,
    slideCount: job.slide_count,
    imageDensity: job.image_density,
    recipeId: job.recipe_id,
    deckTitle: job.deck_title,
    phase: job.phase,
    progress: {
      current: job.progress_current,
      total: job.progress_total,
    },
    events: events.map((event) => ({
      id: Number(event.id),
      step: event.step,
      status: event.status,
      slideNumber: event.slide_number,
      detail: event.detail,
      at: event.created_at,
    })),
    slides: slides.map((slide) => ({
      slideNumber: slide.slide_number,
      slideId: slide.slide_id,
      revision: slide.revision,
      title: slide.title,
    })),
    createdAt: job.created_at,
    startedAt: job.started_at,
    completedAt: job.completed_at,
  };

  if (job.image_model_key) body.model = job.image_model_key;

  if (job.status === "succeeded") {
    body.fileName = job.result_file_name;
    body.downloadPath = `/api/deck-jobs/${job.id}/download`;
  } else if (job.status === "failed") {
    body.error = {
      code: job.error_code || "deck_generation_failed",
      message: job.error_message || "簡報生成失敗，請稍後重試",
    };
  }

  return body;
};

/**
 * Template previews come from the exported PowerPoint, not the source SVG.
 *
 * The browser renders it inside `<img>`, so the illustration has to be inlined
 * here: that sandbox cannot load external resources. Caching is left to the
 * client, which keys previews by the slide's revision.
 */
const handleSlidePreview = async (context, req, job, slideNumber) => {
  const preview = await getDeckSlidePreview({ jobId: job.id, slideNumber });
  if (!preview) {
    context.res = error("這一頁尚未產出", "not_found", 404, req);
    return;
  }

  const rendered = job.assets?.[`preview:${slideNumber}`];
  const loadImage = async (name) => {
    const suffix = name.split(".").pop().toLowerCase();
    const blobName = job.assets?.[name] || (job.status === "processing" &&
      (job.base_assets?.[name] || (name.startsWith(`${job.id}-`) &&
        deckImageBlobName({ jobId: `${job.id}/attempt-${job.lock_version}`, name }))));
    if (!blobName) return null;
    const buffer = await downloadGeneratedBlob({ blobName });
    return { buffer, contentType: IMAGE_CONTENT_TYPES[suffix] || "image/png" };
  };

  context.res = {
    status: 200,
    headers: {
      ...corsHeaders(req),
      "Content-Type": rendered ? "image/jpeg" : "image/svg+xml; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
    body: rendered ? await downloadGeneratedBlob({ blobName: rendered }) : await inlineSlideImages(preview.svg, loadImage),
  };
};

const handleDownload = async (context, req, job) => {
  if (job.status !== "succeeded" || !job.result_blob_name) {
    context.res = error("簡報尚未完成", "not_ready", 409, req);
    return;
  }

  const buffer = await downloadGeneratedBlob({ blobName: job.result_blob_name });
  const fileName = encodeURIComponent(job.result_file_name || "presentation.pptx");

  context.res = {
    status: 200,
    headers: {
      ...corsHeaders(req),
      "Content-Type": PPTX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename*=UTF-8''${fileName}`,
      "Content-Length": String(buffer.length),
      "Cache-Control": "no-store",
    },
    body: buffer,
  };
};

module.exports = async function (context, req) {
  const method = (req.method || "").toUpperCase();
  if (method === "OPTIONS") {
    context.res = options(req);
    return;
  }

  const auth = await requireAuth(context, req);
  if (!auth) return;

  const limited = rateLimit(req, auth.user);
  if (limited.limited) {
    context.res = error("請求過於頻繁，請稍後再試", "rate_limited", 429, req);
    return;
  }

  const identity = await resolveIdentity(auth.user);
  if (!identity.userId || !identity.tenantId) {
    context.res = error("無法辨識使用者", "unauthorized", 401, req);
    return;
  }

  if (method === "GET") {
    const jobId = req.params?.id;
    if (!isUuid(jobId)) {
      context.res = error("job id 格式無效", "bad_request", 400, req);
      return;
    }

    const slideParam = req.params?.slideNumber;
    const slideNumber = slideParam == null ? null : Number(slideParam);
    if (slideParam != null && (!Number.isInteger(slideNumber) || slideNumber < 1)) {
      context.res = error("投影片頁碼格式無效", "bad_request", 400, req);
      return;
    }

    const action = req.params?.action;
    if (slideNumber == null && action && action !== "download") {
      context.res = error("不支援的操作", "not_found", 404, req);
      return;
    }

    const job = await getDeckJobForUser({
      jobId,
      tenantId: identity.tenantId,
      userId: identity.userId,
    });
    if (!job) {
      context.res = error("找不到簡報生成工作", "not_found", 404, req);
      return;
    }

    if (slideNumber != null) {
      await handleSlidePreview(context, req, job, slideNumber);
      return;
    }

    if (action === "download") {
      await handleDownload(context, req, job);
      return;
    }

    context.res = ok(
      buildJobBody(
        job,
        await listDeckJobEvents({ jobId }),
        await listDeckSlidePreviews({ jobId })
      ),
      200,
      req
    );
    return;
  }

  if (method !== "POST") {
    context.res = error("不支援的請求方法", "method_not_allowed", 405, req);
    return;
  }

  if (!isConfigured()) {
    context.res = error(
      "PPT Master 服務尚未設定，請聯絡管理員",
      "service_unavailable",
      503,
      req
    );
    return;
  }

  const { chatId, proposalId, requestId, revision, baseVersionId } = req.body || {};
  if (![chatId, proposalId, requestId].every(isUuid) ||
      (baseVersionId !== null && !isUuid(baseVersionId)) ||
      !Number.isInteger(revision) || revision < 0 ||
      Object.keys(req.body).some((key) => !["chatId", "proposalId", "requestId", "revision", "baseVersionId"].includes(key))) {
    context.res = error("請先確認目前的簡報提案", "bad_request", 400, req);
    return;
  }

  let job;
  try {
    job = await createDeckJob({
      tenantId: identity.tenantId,
      userId: identity.userId,
      chatId, proposalId, requestId, revision, baseVersionId,
    });
  } catch (failure) {
    context.res = failure instanceof DeckChatError
      ? error(failure.message, failure.code, failure.status, req)
      : error("無法建立簡報生成工作", "deck_job_create_failed", 500, req);
    return;
  }

  context.res = ok(
    {
      jobId: job.id,
      status: job.status,
      ...(job.image_model_key ? { model: job.image_model_key } : {}),
      createdAt: job.created_at,
    },
    202,
    req
  );
};
