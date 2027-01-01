const { mapWithConcurrency } = require("./concurrency");
const { generateJson } = require("./llmRuntime");
const pptMaster = require("./pptMasterClient");
const {
  DECK_MAX_REPAIR_ROUNDS,
  inspectSlideSvg,
  slideFileName,
} = require("./deckContract");
const {
  DEFAULT_DESIGN_SYSTEM,
  buildDesignSystemPrompt,
  buildDesignSystemUserMessage,
  normalizeDesignSystem,
} = require("./deckDesign");
const {
  buildAuthoringSystemPrompt,
  buildRepairUserMessage,
  buildSlideUserMessage,
} = require("./svgAuthoringPrompt");

/** Pages share only the design system, so they can be authored side by side. */
const SLIDE_CONCURRENCY = 3;

/** ppt-master checks P01–P05 before authoring P06 on decks of 7+ pages. */
const EARLY_GATE_MIN_SLIDES = 7;
const EARLY_GATE_PAGES = 5;

/**
 * Gate messages that recur on two or more pages. Numbers are masked so the
 * same rule reported with page-specific measurements counts as one problem.
 */
const sharedProblems = (report) => {
  const counts = new Map();
  for (const file of report?.files || []) {
    const seen = new Set();
    for (const message of [...(file.errors || []), ...(file.warnings || [])]) {
      const key = String(message).replace(/\d+(?:\.\d+)?/g, "#");
      if (seen.has(key)) continue;
      seen.add(key);
      const entry = counts.get(key) || { message: String(message), pages: 0 };
      entry.pages += 1;
      counts.set(key, entry);
    }
  }
  return [...counts.values()].filter(({ pages }) => pages >= 2).map(({ message }) => message).slice(0, 8);
};

/** Azure rate limits reset every minute; a background job can wait that out. */
const RATE_LIMIT_WAIT_MS = 60_000;

const stripSvgWrapper = (value) => {
  const text = String(value || "").trim();
  const fenced = text.match(/```(?:svg|xml)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : text).trim();
  const start = candidate.indexOf("<svg");
  const end = candidate.lastIndexOf("</svg>");
  if (start === -1 || end === -1) return candidate;
  return candidate.slice(start, end + "</svg>".length).trim();
};

/**
 * The deck's visual constitution.
 *
 * Pages are authored one call at a time and page 7 never sees page 6, so
 * without a shared palette, type scale and grid a free-form deck arrives as a
 * set of individually pleasant but unrelated slides. This step is what makes
 * them one document.
 *
 * It never fails the job: a deck built on the default system is worth far more
 * than no deck, so a failure is recorded as an event and the default is used.
 */
const generateDesignSystem = async ({ outline, templateSpecs, brief, llm, onProgress }) => {
  try {
    const raw = await generateJson({
      systemMessage: buildDesignSystemPrompt({ templateSpecs }),
      userMessage: buildDesignSystemUserMessage({
        deckTitle: outline.title,
        summary: outline.summary,
        slides: outline.slides,
        brief,
      }),
      maxOutputTokens: 4000,
      llm,
    });
    const designSystem = normalizeDesignSystem(raw);
    await onProgress?.({
      step: "design",
      status: "succeeded",
      detail: `設計系統：${designSystem.name}`,
    });
    return designSystem;
  } catch (error) {
    await onProgress?.({
      step: "design",
      status: "failed",
      detail: `設計系統建立失敗，改用預設樣式：${error.message}`,
    });
    return DEFAULT_DESIGN_SYSTEM;
  }
};

const authorSlideSvg = async ({ systemMessage, userMessage, llm }) => {
  const result = await generateJson({
    systemMessage,
    userMessage,
    maxOutputTokens: 16000,
    maxRetryAfterMs: RATE_LIMIT_WAIT_MS,
    llm,
  });
  const svg = stripSvgWrapper(result?.svg ?? result?.content ?? "");
  if (!svg.startsWith("<svg")) {
    throw new Error("AI 未回傳有效的 SVG 內容");
  }
  return svg;
};

const collectSlideProblems = (report, fileName) => {
  const entry = (report?.files || []).find((file) => file.file === fileName);
  const problems = [...(entry?.errors || [])];
  if (Array.isArray(report?.projectIssues)) {
    problems.push(...report.projectIssues.filter((issue) => String(issue).includes(fileName)));
  }
  return problems;
};

/**
 * One page: author it, then repair it against the local contract until it
 * passes or the rounds run out. Returns the remaining problems rather than
 * throwing so the caller can decide whether to retreat to fixed geometry.
 */
const authorSlideWithRepair = async ({
  systemMessage,
  llm,
  deckTitle,
  slide,
  totalSlides,
  availableImages,
  frameGeometry,
  edit,
}) => {
  let svg = await authorSlideSvg({
    systemMessage,
    llm,
    userMessage: buildSlideUserMessage({
      deckTitle,
      slide,
      totalSlides,
      availableImages,
      frameGeometry,
    }) + (edit ? `\n修改要求：${edit.instruction}\n${edit.context}\n原稿：${edit.svg || "無"}\n僅在要求範圍內修改，遵守可用圖片清單。` : ""),
  });

  let problems = inspectSlideSvg(svg);
  let attempts = 0;
  while (problems.length > 0 && attempts < DECK_MAX_REPAIR_ROUNDS) {
    attempts += 1;
    svg = await authorSlideSvg({
      systemMessage,
      llm,
      userMessage: buildRepairUserMessage({
        slide,
        previousSvg: svg,
        problems,
        frameGeometry,
      }),
    });
    problems = inspectSlideSvg(svg);
  }

  return { svg, attempts, problems };
};

/**
 * Author every slide, then repair rejected slides using the Python quality
 * gate's own error strings until the whole roster passes.
 *
 * Decks of EARLY_GATE_MIN_SLIDES or more follow ppt-master's early gate: the
 * first EARLY_GATE_PAGES pages are written and checked on their own, and the
 * problems they share are handed to the remaining pages so a systematic
 * mistake is fixed once instead of repeated across the deck.
 */
const authorDeck = async ({
  deckId,
  outline,
  systemMessage,
  imagesBySlide = {},
  onProgress,
  onSlidePreview,
  llm,
  retained = {},
  edits = {},
}) => {
  const totalSlides = outline.slides.length;
  const authored = [];
  let completed = 0;

  await onProgress?.({
    step: "slides",
    detail: `逐頁設計版面，共 ${totalSlides} 頁`,
    current: 0,
    total: totalSlides,
  });

  const authorSlide = (pageSystemMessage) => async (slide, index) => {
    await onProgress?.({
      step: "slides",
      slideNumber: slide.slide_number,
      detail: `設計第 ${slide.slide_number} 頁：${slide.title}`,
    });

    const fileName = slideFileName(index);
    const existing = retained[slide.slideId];
    if (existing) {
      await pptMaster.writeSlide({ deckId, name: fileName, content: existing });
      authored[index] = { slide, fileName, svg: existing, retained: true };
      await onSlidePreview?.({ slideNumber: slide.slide_number, title: slide.title, svg: existing });
      completed += 1;
      return;
    }
    const availableImages = imagesBySlide[slide.slide_number] || [];
    const edit = edits[slide.slideId];
    let { svg, attempts, problems } = await authorSlideWithRepair({
      systemMessage: pageSystemMessage,
      llm,
      deckTitle: outline.title,
      slide,
      totalSlides,
      availableImages,
      frameGeometry: false,
      edit: edit && { ...edit, context: `新版順序：${outline.slides.map((page) => `${page.slide_number}. ${page.title}`).join("；")}` },
    });

    /**
     * The retreat. Free-form layout is the default because it produces better
     * pages, but a page that cannot satisfy the compiler contract after a full
     * repair loop gets rebuilt on the frame's pre-solved bounds instead of
     * failing the whole deck. The event is deliberately visible: a rising
     * retreat rate is the signal that the inversion is not working.
     */
    let retreated = false;
    if (problems.length > 0 && !edits[slide.slideId]) {
      retreated = true;
      await onProgress?.({
        step: "slides",
        slideNumber: slide.slide_number,
        detail: `第 ${slide.slide_number} 頁自由版面未通過，改用固定骨架 ${slide.frame} 重新產生`,
      });

      const fallback = await authorSlideWithRepair({
        systemMessage: pageSystemMessage,
        llm,
        deckTitle: outline.title,
        slide,
        totalSlides,
        availableImages,
        frameGeometry: true,
      });
      svg = fallback.svg;
      attempts += fallback.attempts + 1;
      problems = fallback.problems;
    }

    if (problems.length > 0) {
      await onProgress?.({
        step: "slides",
        status: "failed",
        slideNumber: slide.slide_number,
        detail: `第 ${slide.slide_number} 頁不符合 SVG 規範`,
      });
      throw new Error(
        `第 ${slide.slide_number} 頁不符合 SVG 規範：${problems.join("；")}`
      );
    }

    await pptMaster.writeSlide({ deckId, name: fileName, content: svg });
    authored[index] = { slide, fileName, svg, retreated, systemMessage: pageSystemMessage };
    await onSlidePreview?.({
      slideNumber: slide.slide_number,
      title: slide.title,
      svg,
    });

    completed += 1;
    await onProgress?.({
      step: "slides",
      status: "succeeded",
      slideNumber: slide.slide_number,
      detail: retreated
        ? `第 ${slide.slide_number} 頁完成（已退回固定骨架）`
        : attempts > 0
          ? `第 ${slide.slide_number} 頁完成（自我修正 ${attempts} 次）`
          : `第 ${slide.slide_number} 頁完成`,
      current: completed,
      total: totalSlides,
    });
  };

  /** Repair the pages the gate rejected until it passes or the rounds run out. */
  const repairUntilPassing = async (stage, initial) => {
    let report = initial ?? await pptMaster.checkDeck({ deckId, stage });
    for (let round = 1; round <= DECK_MAX_REPAIR_ROUNDS && !report.passed; round += 1) {
      const failing = authored.filter(
        (item) => item && !item.retained && collectSlideProblems(report, item.fileName).length > 0
      );
      if (failing.length === 0) break;

      await onProgress?.({
        step: "quality",
        detail: `修正 ${failing.length} 頁（第 ${round} 輪）`,
        current: totalSlides,
        total: totalSlides,
      });

      await mapWithConcurrency(failing, SLIDE_CONCURRENCY, async (item) => {
        const problems = collectSlideProblems(report, item.fileName);
        const repaired = await authorSlideSvg({
          systemMessage: item.systemMessage,
          llm,
          userMessage: buildRepairUserMessage({
            slide: item.slide,
            previousSvg: item.svg,
            problems,
            frameGeometry: item.retreated,
          }),
        });
        item.svg = repaired;
        await pptMaster.writeSlide({ deckId, name: item.fileName, content: repaired });
        await onSlidePreview?.({
          slideNumber: item.slide.slide_number,
          title: item.slide.title,
          svg: repaired,
        });
        await onProgress?.({
          step: "quality",
          status: "succeeded",
          slideNumber: item.slide.slide_number,
          detail: `第 ${item.slide.slide_number} 頁已修正（第 ${round} 輪）`,
        });
      });

      report = await pptMaster.checkDeck({ deckId, stage });
    }
    return report;
  };

  const earlyCount = totalSlides >= EARLY_GATE_MIN_SLIDES ? EARLY_GATE_PAGES : 0;
  let restSystemMessage = systemMessage;
  if (earlyCount) {
    await mapWithConcurrency(outline.slides.slice(0, earlyCount), SLIDE_CONCURRENCY, authorSlide(systemMessage));
    await onProgress?.({
      step: "quality",
      detail: `前 ${earlyCount} 頁早期檢查`,
      current: completed,
      total: totalSlides,
    });
    const early = await pptMaster.checkDeck({ deckId, stage: "early" });
    const lessons = sharedProblems(early);
    await repairUntilPassing("early", early);
    if (lessons.length) {
      restSystemMessage = `${systemMessage}\n\n# 前 ${earlyCount} 頁檢查發現的共通問題\n以下問題在多頁重複出現，其餘頁面從一開始就要避免：\n${lessons.map((lesson) => `- ${lesson}`).join("\n")}`;
    }
    await onProgress?.({
      step: "quality",
      status: "succeeded",
      detail: lessons.length
        ? `早期檢查完成，${lessons.length} 項共通問題已帶入其餘頁面`
        : "早期檢查完成",
      current: completed,
      total: totalSlides,
    });
  }
  const rest = outline.slides.slice(earlyCount);
  await mapWithConcurrency(rest, SLIDE_CONCURRENCY, (slide, index) =>
    authorSlide(restSystemMessage)(slide, earlyCount + index)
  );

  const retreatedCount = authored.filter((item) => item.retreated).length;
  await onProgress?.({
    step: "slides",
    status: "succeeded",
    detail:
      retreatedCount > 0
        ? `${totalSlides} 頁版面完成（其中 ${retreatedCount} 頁退回固定骨架）`
        : `${totalSlides} 頁版面完成`,
    current: totalSlides,
    total: totalSlides,
  });

  await onProgress?.({
    step: "quality",
    detail: "版面品質檢查",
    current: totalSlides,
    total: totalSlides,
  });

  const report = await repairUntilPassing("final");

  if (!report.passed) {
    const details = [
      ...(report.files || [])
        .filter((file) => (file.errors || []).length > 0)
        .map((file) => `${file.file}: ${file.errors[0]}`),
      ...(report.projectIssues || []),
    ]
      .slice(0, 3)
      .join("；");
    throw new Error(`投影片品質檢查未通過：${details || "未知錯誤"}`);
  }

  await onProgress?.({
    step: "quality",
    status: "succeeded",
    detail: "全部通過品質檢查",
  });

  return { report, slideCount: authored.length, authored };
};

module.exports = {
  authorDeck,
  buildAuthoringSystemPrompt,
  generateDesignSystem,
  stripSvgWrapper,
};
