const { query, getPool } = require("./db");
const { uploadGeneratedBlob, downloadGeneratedBlob, deleteGeneratedBlob } = require("./blobStorage");
const { downloadUploadBuffer } = require("./uploadStorage");
const {
  DocumentConversionError,
  getExtension,
  inferMimeType,
  parseDocumentBuffer,
} = require("./documentParser");
const { resolveOwnedDocumentUpload } = require("./documentUploads");
const pptMaster = require("./pptMasterClient");
const { authorDeck, generateDesignSystem } = require("./deckAuthor");
const { LlmConfigurationError, resolveRoleModel } = require("./llmModels");
const { ensureModelPolicy } = require("./modelPolicy");
const { withImageModelTransaction } = require("./imageModels");
const { generateDeckImages, deckImageBlobName } = require("./deckImages");
const { buildAuthoringSystemPrompt } = require("./svgAuthoringPrompt");
const { DECK_STEP_LABELS: STEP_LABELS, imageCredit } = require("./deckContract");
const { listSlideImageNames, replaceSlideImage } = require("./deckPreview");
const { createJobPoller } = require("./jobPoller");
const { DeckChatError } = require("./deckChatPlan");
const { prepareDeckTemplate, templateColors, unpackTemplateExport } = require("./deckTemplate");
const { deckMotion } = require("./deckRecipes");

const MAX_ATTEMPTS = 2;
/**
 * A 20-page deck runs an outline call, a design-system call, illustrations and
 * then one authoring call per page plus its repair rounds, so the lock has to
 * outlast a worst case that is far longer than the 12-page ceiling assumed.
 */
const LOCK_TIMEOUT_MINUTES = Number(process.env.DECK_JOB_TIMEOUT_MINUTES || 60);
const RETRY_DELAY_SECONDS = 15;

const admitDeckJob = async (client, { chat, proposal, requestId }) => {
  const { snapshot } = proposal;
  const { outline, settings } = snapshot;
  const needsImage = snapshot.kind === "generate"
    ? outline.slides.some((slide) => slide.needs_image)
    : snapshot.kind === "edit" && snapshot.changes.some(({ type, slideId }) => type === "repaint" ||
      (type === "insert" && settings.imageDensity !== "none" &&
        outline.slides.some((slide) => slide.slideId === slideId && slide.needs_image)));
  const imageModelKey = needsImage ? (await ensureModelPolicy(chat.tenant_id, client)).defaultModel : null;
  const { rows: [job] } = await client.query(
    `INSERT INTO deck_generation_jobs
       (tenant_id, user_id, chat_id, base_version_id, proposal_id, request_id, snapshot,
        input_kind, source_file_name, slide_count, image_density, recipe_id, image_model_key, progress_total)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $10)
     RETURNING id, status, image_model_key, created_at`,
    [chat.tenant_id, chat.user_id, chat.id, chat.version_id, proposal.id, requestId, snapshot,
      snapshot.sourceUploadId ? "document" : "topic", snapshot.fileName || null,
      outline.slides.length, settings.imageDensity, settings.recipeId, imageModelKey]
  );
  return job;
};

const createDeckJob = async ({ tenantId, userId, chatId, proposalId, requestId, revision, baseVersionId }) => {
  const job = await withImageModelTransaction(tenantId, async (client) => {
    const { rows: [chat] } = await client.query(
      "SELECT * FROM deck_chats WHERE id = $1 AND tenant_id = $2 AND user_id = $3 AND is_current FOR UPDATE",
      [chatId, tenantId, userId]
    );
    if (!chat) throw new DeckChatError("找不到簡報對話", "not_found", 404);
    const { rows: [replay] } = await client.query(
      "SELECT id, status, image_model_key, created_at FROM deck_generation_jobs WHERE chat_id = $1 AND request_id = $2",
      [chatId, requestId]
    );
    if (replay) return replay;
    const busy = await client.query(
      `SELECT 1 FROM deck_generation_jobs WHERE chat_id = $1 AND status IN ('queued', 'processing')
       UNION ALL SELECT 1 FROM deck_chat_turns WHERE chat_id = $1 AND status IN ('queued', 'processing')`,
      [chatId]
    );
    if (chat.revision !== revision || chat.version_id !== baseVersionId ||
        chat.proposal?.id !== proposalId || chat.proposal.baseVersionId !== baseVersionId || busy.rowCount) {
      throw new DeckChatError("簡報已有新狀態，請重新確認", "deck_conflict", 409);
    }
    const admitted = await admitDeckJob(client, { chat, proposal: chat.proposal, requestId });
    await client.query(
      "UPDATE deck_chat_turns SET job_id = $3 WHERE chat_id = $1 AND id = $2",
      [chatId, chat.proposal.turnId, admitted.id]
    );
    await client.query("UPDATE deck_chats SET revision = revision + 1 WHERE id = $1", [chatId]);
    return admitted;
  });
  wakeDeckJobWorker();
  return job;
};

const getDeckJobForUser = async ({ jobId, tenantId, userId }) => {
  const result = await query(
    `SELECT id, input_kind, topic, source_file_name, slide_count, image_density, image_model_key,
            style_id, layout_id, brand_id, recipe_id,
            brief_purpose, brief_audience, brief_outcome, deck_title, status, phase,
            progress_current, progress_total, attempts, result_blob_name,
            result_file_name, error_code, error_message,
            created_at, started_at, completed_at, assets, lock_version,
            (SELECT base.assets FROM deck_generation_jobs base
               WHERE base.id = job.base_version_id AND base.chat_id = job.chat_id) AS base_assets
     FROM deck_generation_jobs job
     WHERE id = $1 AND tenant_id = $2 AND user_id = $3
     LIMIT 1`,
    [jobId, tenantId, userId]
  );
  return result.rows[0] || null;
};

/** Append one step to the job trace. Never let tracing break generation. */
const recordDeckJobEvent = async ({ job, step, status, slideNumber, detail }) => {
  try {
    await query(
      `INSERT INTO deck_job_events (job_id, step, status, slide_number, detail)
       SELECT id, $2, $3, $4, $5 FROM deck_generation_jobs
       WHERE id = $1 AND lock_version = $6 AND status = 'processing' FOR UPDATE`,
      [job.id, step, status, slideNumber ?? null, detail || null, job.lock_version]
    );
  } catch (error) {
    console.warn("[deck-jobs] Failed to record job event:", {
      jobId: job.id,
      step,
      status,
      message: error.message,
    });
  }
};

const listDeckJobEvents = async ({ jobId }) => {
  const result = await query(
    `SELECT id, step, status, slide_number, detail, created_at
     FROM deck_job_events
     WHERE job_id = $1
     ORDER BY id`,
    [jobId]
  );
  return result.rows;
};

/**
 * Keep the authored SVG so the browser can preview the page while the job is
 * still running. A quality repair rewrites the same page, so `revision` bumps
 * and becomes the client's cache key. Like the event trace, this is
 * best-effort: losing a preview must never break generation.
 */
const saveDeckSlidePreview = async ({ job, slideNumber, slideId, title, svg }) => {
  try {
    await query(
      `INSERT INTO deck_slide_previews (job_id, slide_number, title, svg, slide_id)
       SELECT id, $2, $3, $4, $5 FROM deck_generation_jobs
       WHERE id = $1 AND lock_version = $6 AND status = 'processing' FOR UPDATE
       ON CONFLICT (job_id, slide_number) DO UPDATE
         SET title = EXCLUDED.title,
             svg = EXCLUDED.svg,
             slide_id = EXCLUDED.slide_id,
             revision = deck_slide_previews.revision + 1,
             updated_at = now()`,
      [job.id, slideNumber, title || null, svg, slideId, job.lock_version]
    );
  } catch (error) {
    console.warn("[deck-jobs] Failed to save slide preview:", {
      jobId: job.id,
      slideNumber,
      message: error.message,
    });
  }
};

const listDeckSlidePreviews = async ({ jobId }) => {
  const result = await query(
    `SELECT slide_number, slide_id, revision, title
     FROM deck_slide_previews
     WHERE job_id = $1
     ORDER BY slide_number`,
    [jobId]
  );
  return result.rows;
};

const getDeckSlidePreview = async ({ jobId, slideNumber }) => {
  const result = await query(
    `SELECT slide_number, revision, title, svg
     FROM deck_slide_previews
     WHERE job_id = $1 AND slide_number = $2
     LIMIT 1`,
    [jobId, slideNumber]
  );
  return result.rows[0] || null;
};

const failTimedOutDeckJobs = () =>
  query(
    `UPDATE deck_generation_jobs
     SET status = 'failed',
         error_code = 'worker_timeout',
         error_message = '簡報生成逾時，請重新提交',
         completed_at = now(),
         updated_at = now()
     WHERE status = 'processing'
       AND locked_at < now() - make_interval(mins => $1::int)
       AND attempts >= $2`,
    [LOCK_TIMEOUT_MINUTES, MAX_ATTEMPTS]
  );

const claimNextDeckJob = async () => {
  const result = await query(
    `WITH candidate AS (
         SELECT id
         FROM deck_generation_jobs
         WHERE (
             (status = 'queued' AND available_at <= now())
             OR (
               status = 'processing'
               AND locked_at < now() - make_interval(mins => $1::int)
               AND attempts < $2
             )
           )
         ORDER BY created_at
         FOR UPDATE SKIP LOCKED
         LIMIT 1
       )
       UPDATE deck_generation_jobs AS jobs
       SET status = 'processing',
           attempts = jobs.attempts + 1,
           lock_version = jobs.lock_version + 1,
           locked_at = now(),
           phase = '準備中',
           started_at = COALESCE(jobs.started_at, now()),
           updated_at = now()
       FROM candidate
       WHERE jobs.id = candidate.id
       RETURNING jobs.*`,
    [LOCK_TIMEOUT_MINUTES, MAX_ATTEMPTS]
  );
  return result.rows[0] || null;
};

const updateDeckJobProgress = async ({ job, phase, current, total }) => {
  const result = await query(
    `UPDATE deck_generation_jobs
     SET phase = COALESCE($2, phase),
         progress_current = COALESCE($3, progress_current),
         progress_total = COALESCE($4, progress_total),
         locked_at = now(),
         updated_at = now()
     WHERE id = $1 AND status = 'processing' AND lock_version = $5`,
    [job.id, phase ?? null, current ?? null, total ?? null, job.lock_version]
  );
  if (!result.rowCount) throw new Error("簡報工作已由其他程序接手");
};

const publishVersion = async ({ job, blobName, outline, designSystem, assets, authored }) => {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const { rows: [chat] } = await client.query(
      "SELECT version_id FROM deck_chats WHERE id = $1 FOR UPDATE", [job.chat_id]
    );
    if (!chat || chat.version_id !== job.base_version_id) throw new Error("簡報基準版本已改變");
    const updated = await client.query(
    `UPDATE deck_generation_jobs
     SET status = 'succeeded',
         phase = '已完成',
         progress_current = $5,
         progress_total = $5,
         deck_title = $4,
         result_blob_name = $2,
         result_file_name = $3,
         error_code = NULL,
         error_message = NULL,
         locked_at = NULL,
         completed_at = now(),
         updated_at = now(), design_system = $7, assets = $8,
         snapshot = jsonb_set(snapshot, '{outline}', $9::jsonb)
     WHERE id = $1 AND status = 'processing' AND lock_version = $6`,
      [job.id, blobName, `${outline.title}.pptx`, outline.title, outline.slides.length,
        job.lock_version, designSystem, assets, outline]
    );
    if (!updated.rowCount) throw new Error("簡報工作已由其他程序接手");
    for (const { slide, svg } of authored) {
      await client.query(
        `INSERT INTO deck_slide_previews (job_id, slide_number, slide_id, title, svg)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (job_id, slide_number) DO UPDATE SET slide_id = EXCLUDED.slide_id,
           title = EXCLUDED.title, svg = EXCLUDED.svg, updated_at = now(),
           revision = deck_slide_previews.revision + ($6::boolean OR deck_slide_previews.svg IS DISTINCT FROM EXCLUDED.svg)::int`,
        [job.id, slide.slide_number, slide.slideId, slide.title, svg, Boolean(job.snapshot.template)]
      );
    }
    await client.query("DELETE FROM deck_slide_previews WHERE job_id = $1 AND slide_number > $2",
      [job.id, authored.length]);
    await client.query(
      "UPDATE deck_chats SET version_id = $2, revision = revision + 1, proposal = NULL WHERE id = $1",
      [job.chat_id, job.id]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const markDeckJobFailure = async ({ job, error }) => {
  const { id: jobId, attempts, lock_version: lockVersion } = job;
  const message = error?.message || "簡報生成失敗，請稍後重試";
  const retryable = !(error instanceof LlmConfigurationError || error instanceof DeckChatError);

  if (retryable && attempts < MAX_ATTEMPTS) {
    await query(
      `UPDATE deck_generation_jobs
       SET status = 'queued',
           available_at = now() + make_interval(secs => $2::int),
           locked_at = NULL,
           phase = '排隊重試中',
           error_code = 'retrying',
           error_message = $3,
           updated_at = now()
       WHERE id = $1 AND status = 'processing' AND lock_version = $4`,
      [jobId, RETRY_DELAY_SECONDS, message, lockVersion]
    );
    console.warn("[deck-jobs] Job retrying:", { jobId, attempts, message });
    return;
  }

  await query(
    `UPDATE deck_generation_jobs
     SET status = 'failed',
         phase = NULL,
         error_code = $3,
         error_message = $2,
         locked_at = NULL,
         completed_at = now(),
         updated_at = now()
     WHERE id = $1 AND status = 'processing' AND lock_version = $4`,
    [jobId, message, error.code || "deck_generation_failed", lockVersion]
  );

  console.error("[deck-jobs] Job failed permanently:", { jobId, attempts, message });
};

/** Formats ppt-master converts with their embedded pictures extracted. */
const PICTURE_SOURCE_EXTENSIONS = new Set(["pdf", "docx", "doc", "odt", "rtf", "pptx", "html", "htm", "epub"]);

/**
 * Extract Markdown and embedded pictures from the uploaded source.
 *
 * Documents that can carry pictures go through ppt-master's own converter,
 * which names each usable picture (`source-01.png`) in the Markdown so the
 * outline can place it. Other formats use AnyDoc; anything AnyDoc cannot read
 * falls back to the sidecar as well.
 */
const extractSource = async ({ sourceUpload }) => {
  const sourceFileName = sourceUpload.original_file_name;
  const buffer = await downloadUploadBuffer(sourceUpload);
  const storedContentType = String(sourceUpload.content_type || "")
      .split(";", 1)[0]
      .trim()
      .toLowerCase();
  const contentType =
      storedContentType && storedContentType !== "application/octet-stream"
        ? storedContentType
        : inferMimeType(sourceFileName);

  const convertWithSidecar = async () => {
    const converted = await pptMaster.convertSource({
      fileName: sourceFileName,
      buffer,
      contentType,
    });
    const markdown = String(converted?.markdown || "").trim();
    if (!markdown) {
      throw new Error("無法從文件擷取可用內容，請改用其他文件");
    }
    return { markdown, images: Array.isArray(converted.images) ? converted.images : [] };
  };

  if (PICTURE_SOURCE_EXTENSIONS.has(getExtension(sourceFileName))) {
    return convertWithSidecar();
  }

  let parsed = null;
  try {
    parsed = await parseDocumentBuffer({
      buffer,
      fileName: sourceFileName,
      mimeType: contentType,
    });
  } catch (error) {
    if (!(error instanceof DocumentConversionError)) throw error;
    parsed = null;
  }

  if (parsed?.kind === "text" && parsed.text.trim()) {
    return { markdown: parsed.text, images: [] };
  }
  return convertWithSidecar();
};

/**
 * The source document's pictures, converted again at job time: the planning
 * turn keeps only their names, so the bytes never sit in a proposal.
 */
const loadSourceImages = async (job) => {
  const upload = job.snapshot.sourceUploadId && await resolveOwnedDocumentUpload({
    uploadId: job.snapshot.sourceUploadId, tenantId: job.tenant_id, userId: job.user_id,
  });
  if (!upload) throw new DeckChatError("參考文件已過期，無法放入文件中的圖片");
  const { images } = await extractSource({ sourceUpload: upload });
  return new Map(images.map(({ name, data, contentType }) => [name, { buffer: Buffer.from(data, "base64"), contentType }]));
};

const resolveTemplateSpecs = async ({ styleId, layoutId }) => {
  const requests = [
    styleId ? { kind: "style", templateId: styleId } : null,
    layoutId ? { kind: "layout", templateId: layoutId } : null,
  ].filter(Boolean);

  const specs = await Promise.all(
    requests.map((request) => pptMaster.getTemplateSpec(request))
  );
  return specs;
};

const cleanAttempt = async (jobId, staged) => {
  if (!staged.size) return;
  try {
    const { rows: [saved] } = await query(
      "SELECT assets, result_blob_name FROM deck_generation_jobs WHERE id = $1", [jobId]
    );
    const used = new Set([saved?.result_blob_name, ...Object.values(saved?.assets || {})]);
    const results = await Promise.allSettled(
      [...staged].filter((blobName) => !used.has(blobName)).map((blobName) => deleteGeneratedBlob({ blobName }))
    );
    if (results.some(({ status }) => status === "rejected")) {
      console.warn("[deck-jobs] Failed to clean up staged assets:", { jobId });
    }
  } catch (error) {
    console.warn("[deck-jobs] Could not verify staged asset ownership:", { jobId, code: error?.code });
  }
};

const processDeckJob = async (job) => {
  let currentStep = "design";
  const staged = new Set();

  /**
   * One reporter for both surfaces: the job row carries the headline phase and
   * page counter, the event log carries the step-by-step trace the UI renders.
   * Per-slide events only move the counter so the headline stays readable.
   */
  const report = async ({ step, status = "running", detail, slideNumber, current, total }) => {
    currentStep = step;
    await updateDeckJobProgress({
      job,
      phase: slideNumber == null ? detail || STEP_LABELS[step] || null : null,
      current,
      total,
    });
    await recordDeckJobEvent({ job, step, status, slideNumber, detail });
  };

  try {
    if (!job.snapshot) throw new DeckChatError("請重新確認簡報大綱");
    const { outline, settings, template, changes = [] } = job.snapshot;
    const restyling = job.snapshot.kind === "restyle";
    const editing = job.snapshot.kind === "edit" || restyling;
    await report({ step: "design", detail: template ? "讀取簡報範本" : editing ? "載入簡報設計" : "建立設計系統", current: 0, total: outline.slides.length });
    const [llm, fonts, templateSpecs] = await Promise.all([
      restyling ? null : resolveRoleModel(job.tenant_id, "deck_authoring"),
      restyling ? null : pptMaster.getFonts(),
      resolveTemplateSpecs(settings),
    ]);
    const base = editing || (template && job.base_version_id) ? (await query(
      "SELECT design_system, assets, snapshot FROM deck_generation_jobs WHERE id = $1 AND chat_id = $2 AND status = 'succeeded'",
      [job.base_version_id, job.chat_id]
    )).rows[0] : null;
    if (editing && !base?.design_system) throw new DeckChatError("找不到可編輯的基準版本");
    const deck = await pptMaster.createDeck({ name: "pixora_deck" });
    try {
      const themes = template && await prepareDeckTemplate({ job, base, deckId: deck.deckId });
      if (themes) templateSpecs.push({
        kind: "theme", id: "PowerPoint",
        spec: `採用以下色票：${JSON.stringify(editing ? base.design_system.palette : themes.content.palette)}。母片背景、標誌與固定裝飾由匯出程序加入，請勿重繪或用滿版圖遮住。`,
      });
      const designSystem = editing ? base.design_system
        : { ...await generateDesignSystem({ outline, templateSpecs, brief: settings, llm, onProgress: report }), ...themes?.content };
      if (editing) await report({ step: "design", status: "succeeded", detail: themes ? "已讀取範本母片與佈景主題" : "已載入原簡報設計" });

      const assetPrefix = `${job.id}/attempt-${job.lock_version}`;
      const retained = {};
      const edits = {};
      const assets = {};
      const imagesBySlide = {};
      const repaint = new Map();
      let imageSlides = outline.slides;
      if (editing) {
        const { rows: pages } = await query(
          "SELECT slide_id, svg FROM deck_slide_previews WHERE job_id = $1", [job.base_version_id]
        );
        const prior = new Map(pages.map((page) => [page.slide_id, page.svg]));
        imageSlides = [];
        for (const slide of outline.slides) {
          const actions = changes.filter((change) => change.slideId === slide.slideId);
          const inserted = actions.some(({ type }) => type === "insert");
          const redraw = actions.find(({ type }) => type === "repaint");
          const instructions = actions.filter(({ type }) => ["repaint", "reference", "redo", "revise"].includes(type));
          const svg = prior.get(slide.slideId);
          if (!svg && !inserted) throw new DeckChatError(`找不到第 ${slide.slide_number} 頁原稿`);
          if (redraw) {
            const names = listSlideImageNames(svg);
            const before = base.snapshot?.outline?.slides.find((page) => page.slideId === slide.slideId);
            repaint.set(slide.slide_number, { slideId: slide.slideId, svg, previousImage: names[0],
              replaceOnly: instructions.length === 1 && names.length === 1 && !imageCredit(before) });
            imageSlides.push({ ...slide, needs_image: true, image_prompt: redraw.instruction });
          } else if (inserted) {
            if (settings.imageDensity !== "none" && slide.needs_image) {
              imageSlides.push({ ...slide, image_prompt: slide.image_prompt || slide.title });
            }
          } else {
            const names = listSlideImageNames(svg);
            for (const name of names) {
              if (assets[name]) continue;
              const blobName = base.assets?.[name];
              if (!blobName) throw new DeckChatError(`第 ${slide.slide_number} 頁缺少原始配圖`);
              const buffer = await downloadGeneratedBlob({ blobName });
              await pptMaster.writeImage({ deckId: deck.deckId, name, buffer,
                credit: imageCredit(slide), sourceUrl: slide.image_reference_url,
                contentType: name.endsWith(".webp") ? "image/webp" : /\.jpe?g$/i.test(name) ? "image/jpeg" : "image/png" });
              assets[name] = blobName;
            }
            imagesBySlide[slide.slide_number] = names;
          }
          if (!instructions.length && !inserted) retained[slide.slideId] = svg;
          else if (!inserted) edits[slide.slideId] = {
            instruction: instructions.map(({ instruction }) => instruction).join("\n"), svg,
          };
        }
      }
      const freshImages = await generateDeckImages({
        deckId: deck.deckId,
        jobId: assetPrefix,
        outline: { ...outline, slides: imageSlides },
        artDirection: designSystem.artDirection,
        tenantId: job.tenant_id,
        modelKey: job.image_model_key,
        loadSourceImages: () => loadSourceImages(job),
        onProgress: report,
        imageName: (slide, suffix) => `${job.id}-${job.lock_version}-${slide.slideId}.${suffix}`,
        onStored: (name) => {
          assets[name] = deckImageBlobName({ jobId: assetPrefix, name });
          staged.add(assets[name]);
        },
      });
      for (const [page, { slideId, svg, previousImage, replaceOnly }] of repaint) {
        if (!freshImages[page]?.length) throw new DeckChatError(`第 ${page} 頁配圖重畫失敗，已保留原版`);
        if (replaceOnly) retained[slideId] = replaceSlideImage(svg, previousImage, freshImages[page][0]);
      }
      Object.assign(imagesBySlide, freshImages);

      const { authored } = await authorDeck({
        deckId: deck.deckId,
        outline,
        imagesBySlide,
        llm,
        retained,
        edits,
        systemMessage: buildAuthoringSystemPrompt({
          fontFamilies: fonts?.families,
          templateSpecs,
          designSystem,
        }),
        onProgress: report,
        onSlidePreview: ({ slideNumber, title, svg }) =>
          saveDeckSlidePreview({ job, slideNumber, slideId: outline.slides[slideNumber - 1].slideId, title, svg }),
      });
      const finalAssets = {};
      for (const { slide, svg } of authored) {
        const names = listSlideImageNames(svg);
        if (repaint.has(slide.slide_number) && !freshImages[slide.slide_number].some((name) => names.includes(name))) {
          throw new DeckChatError(`第 ${slide.slide_number} 頁未套用重畫配圖，已保留原版`);
        }
        for (const name of names) {
          if (!imagesBySlide[slide.slide_number]?.includes(name) || !assets[name]) {
            throw new DeckChatError(`第 ${slide.slide_number} 頁引用了無法使用的配圖`);
          }
          finalAssets[name] = assets[name];
        }
      }

      await report({
        step: "export",
        detail: "匯出 PowerPoint",
        current: outline.slides.length,
        total: outline.slides.length,
      });
      const exported = await pptMaster.exportDeck({
        deckId: deck.deckId,
        fileStem: "pixora_deck",
        motion: deckMotion(settings.recipeId),
        ...(themes && { roles: outline.slides.map((slide) => slide.page_role), colors: templateColors(designSystem, themes) }),
      });
      const pptx = themes ? await unpackTemplateExport({
        buffer: exported, count: outline.slides.length, assetPrefix, staged, assets: finalAssets,
      }) : exported;

      const blobName = `decks/${assetPrefix}/presentation.pptx`;
      staged.add(blobName);
      await uploadGeneratedBlob({
        blobName,
        buffer: pptx,
        contentType: pptMaster.PPTX_CONTENT_TYPE,
      });
      await report({
        step: "export",
        status: "succeeded",
        detail: `${outline.title}.pptx`,
      });

      await publishVersion({ job, blobName, outline, designSystem, assets: finalAssets, authored });
    } finally {
      await pptMaster
        .deleteDeck({ deckId: deck.deckId })
        .catch((error) =>
          console.warn("[deck-jobs] Failed to clean up deck workspace:", error.message)
        );
    }
  } catch (error) {
    await recordDeckJobEvent({
      job,
      step: currentStep,
      status: "failed",
      detail: error.message,
    });
    throw error;
  } finally {
    await cleanAttempt(job.id, staged);
  }
};

const processNextDeckJob = async () => {
  const job = await claimNextDeckJob();
  if (!job) return false;

  try {
    await processDeckJob(job);
  } catch (error) {
    await markDeckJobFailure({ job, error });
  }

  return true;
};

const deckJobWorker = createJobPoller({
  name: "deck-jobs",
  minMs: Number(process.env.DECK_JOB_POLL_MS || 5000),
  sweep: failTimedOutDeckJobs,
  cycle: processNextDeckJob,
});
const wakeDeckJobWorker = () => deckJobWorker.wake();

const startDeckJobWorker = () => {
  if (!pptMaster.isConfigured()) {
    console.warn(
      "[deck-jobs] PPT_MASTER_SERVICE_URL/KEY not configured; deck job worker is disabled"
    );
    return;
  }
  deckJobWorker.start();
};

module.exports = {
  createDeckJob,
  admitDeckJob,
  extractSource,
  getDeckJobForUser,
  getDeckSlidePreview,
  listDeckJobEvents,
  listDeckSlidePreviews,
  processNextDeckJob,
  wakeDeckJobWorker,
  startDeckJobWorker,
};
