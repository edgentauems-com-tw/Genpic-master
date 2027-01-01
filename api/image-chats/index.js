const { ok, error, options } = require("../_shared/http");
const { requireAuth } = require("../_shared/auth");
const { rateLimit } = require("../_shared/rateLimit");
const { resolveIdentity } = require("../_shared/identity");
const { ImageModelError } = require("../_shared/imageModelConfig");
const { createImageJob } = require("../_shared/imageJobs");
const { buildImagePrompt, buildTransformPrompt } = require("../_shared/imagePrompt");
const { resolveOwnedImageUpload } = require("../_shared/imageUploads");
const { WebReferenceImageError, storeWebReferenceImage } = require("../_shared/webReferenceImage");
const { LlmConfigurationError, resolveRoleModel } = require("../_shared/llmModels");
const { LlmStreamError, streamResponse } = require("../_shared/llmRuntime");
const {
  CONTEXT_MESSAGE_LIMIT,
  ImageChatDecisionError,
  MAX_OUTPUT_TOKENS,
  MAX_WEB_SEARCHES_PER_TURN,
  buildModelMessages,
  buildSystemMessage,
  resolveDecision,
  toolsFor,
} = require("../_shared/imageChatAgent");
const chats = require("../_shared/imageChats");
const chatMemory = require("../_shared/imageChatMemory");

const { ImageChatRequestError } = chats;

/** Replies streaming in this process, so a stop request can cut the model call short. */
const activeTurns = new Map();

const isKnownError = (err) =>
  err instanceof ImageChatRequestError ||
  err instanceof ImageModelError ||
  err instanceof LlmConfigurationError ||
  err instanceof WebReferenceImageError;

const queueImage = ({ identity, turn, reference, mask, image, position, assistantMessage, text, onPrompt }) => {
  const { settings, style } = turn;
  const generate = image.action === "generate";
  const prompt = generate
    ? buildImagePrompt({
        userScript: image.prompt,
        stylePrompt: style?.prompt,
        styleTags: style?.tags,
        purpose: image.purpose,
        imageLanguage: settings.imageLanguage,
        aspectRatio: settings.aspectRatio,
        hasReferenceImage: Boolean(reference),
      })
    : buildTransformPrompt({
        mode: "refine",
        prompt: image.prompt,
        imageLanguage: settings.imageLanguage,
        aspectRatio: settings.aspectRatio,
        masked: Boolean(mask),
      });
  const sourceJobId = generate ? null : turn.sourceJobId;
  onPrompt();

  return createImageJob({
    tenantId: identity.tenantId,
    userId: identity.userId,
    prompt,
    aspectRatio: settings.aspectRatio,
    quality: settings.quality ?? undefined,
    operation: generate && !reference ? "generate" : "edit",
    sourceUploadId: generate && reference ? reference.id : null,
    sourceJobId,
    maskUploadId: generate ? null : mask?.id ?? null,
    transparentBackground: image.transparentBackground,
    afterInsert: (client, job) =>
      chats.attachImageJob(client, {
        messageId: assistantMessage.id,
        action: image.action,
        job,
        sourceJobId,
        content: text,
        prompt: image.prompt,
        position,
      }),
  });
};

const describeFailure = (err, { disconnected, stopped }) => {
  if (disconnected) {
    return { status: "interrupted", code: "client_disconnected", message: "連線中斷，回覆未完成" };
  }
  if (stopped) {
    return { status: "interrupted", code: "stopped", message: "回覆已停止" };
  }
  if (err instanceof LlmStreamError) {
    return {
      status: err.code === "aborted" ? "interrupted" : "failed",
      code: err.code === "aborted" ? "stopped" : err.code,
      message: err.message,
    };
  }
  if (err instanceof ImageChatDecisionError || isKnownError(err)) {
    return { status: "failed", code: err.code, message: err.message };
  }
  return { status: "failed", code: "chat_failed", message: "對話回覆失敗，請稍後重試" };
};

/**
 * Streams one assistant reply. Validation and turn admission fail as JSON;
 * once the event stream is open, every outcome is reported as events and the
 * stream always ends with `done` unless the client is gone.
 */
const runTurn = async (context, { identity, owner, turn }) => {
  const existing = await chats.getTurnMessages({ chatId: owner.chatId, turnId: turn.turnId });
  if (existing.assistantMessage) {
    // A resent request: report the accepted turn instead of answering twice.
    const stream = context.openEventStream();
    stream.send("turn", { chatId: owner.chatId, turnId: turn.turnId, ...existing });
    stream.send("done", { message: existing.assistantMessage });
    stream.end();
    return;
  }

  let upload = null;
  if (turn.attachmentUploadId) {
    upload = await resolveOwnedImageUpload({
      uploadId: turn.attachmentUploadId,
      tenantId: identity.tenantId,
      userId: identity.userId,
    });
    if (!upload) throw new ImageChatRequestError("找不到可用的附圖", "upload_not_found", 404);
  }
  if (turn.sourceJobId) {
    await chats.requireOwnedSucceededJob({ ...identity, jobId: turn.sourceJobId });
  }
  let mask = null;
  if (turn.maskUploadId) {
    mask = await resolveOwnedImageUpload({
      uploadId: turn.maskUploadId,
      tenantId: identity.tenantId,
      userId: identity.userId,
    });
    if (!mask) throw new ImageChatRequestError("找不到編輯遮罩", "mask_not_found", 404);
  }
  const llm = await resolveRoleModel(identity.tenantId, "image_chat");
  const [history, memory] = await Promise.all([
    chats.listContextMessages({ chatId: owner.chatId, limit: CONTEXT_MESSAGE_LIMIT }),
    chatMemory.getMemory(identity),
  ]);
  const { userMessage, assistantMessage } = await chats.beginTurn(owner, turn);

  const stream = context.openEventStream();
  const stop = new AbortController();
  activeTurns.set(turn.turnId, stop);
  const agentTurn = {
    settings: turn.settings,
    style: turn.style,
    memory: memory.content,
    hasAttachment: Boolean(upload),
    hasSelectedImage: Boolean(turn.sourceJobId),
    hasMask: Boolean(mask),
  };
  let text = "";
  let reasoning = "";
  const searches = new Map();
  const tools = toolsFor(agentTurn);
  let steps = [{ kind: "preferences", status: "completed" }];
  const report = (next) => {
    steps = next;
    stream.send("steps", { steps });
  };
  const start = (kind) => report([...steps, { kind, status: "running" }]);
  const finish = (status = "completed") => {
    const current = steps.at(-1);
    if (current.status === "running") report([...steps.slice(0, -1), { kind: current.kind, status }]);
  };

  try {
    stream.send("turn", { chatId: owner.chatId, turnId: turn.turnId, userMessage, assistantMessage });
    try {
      start("analysis");
      const reply = await streamResponse({
        llm,
        systemMessage: buildSystemMessage(agentTurn),
        messages: buildModelMessages(history, turn.content),
        tools,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        maxWebSearches: MAX_WEB_SEARCHES_PER_TURN,
        signal: AbortSignal.any([stream.signal, stop.signal]),
        onTextDelta: (delta) => {
          text += delta;
          stream.send("delta", { text: delta });
        },
        onReasoningDelta: (delta) => {
          reasoning += delta;
          stream.send("reasoning", { text: delta });
        },
        onSearch: (search) => {
          searches.set(search.id, search);
          stream.send("search", search);
        },
        onToolStart: (name) => {
          if (tools.some((tool) => tool.name === name)) {
            report([...steps.slice(0, -1), { ...steps.at(-1), preparing: name }]);
          }
        },
      });
      searches.clear();
      if (reply.searches.length || reply.reasoning) {
        await chats.recordActivity(assistantMessage.id, {
          ...(reply.searches.length && { searches: reply.searches }),
          ...(reply.reasoning && { reasoning: reply.reasoning }),
        });
      }
      reasoning = "";
      const { images, notes } = resolveDecision(reply.toolCalls, agentTurn, reply.searches);
      finish();
      if (notes.length > 0) {
        start("remember_preference");
        await chatMemory.appendMemoryNotes({ ...identity, notes });
        await chats.recordMemoryNotes(assistantMessage.id, notes);
        stream.send("memory", { notes });
        finish();
      }
      const referenceUrls = [...new Set(images.map((image) => image.referenceUrl).filter(Boolean))];
      const references = new Map();
      if (referenceUrls.length > 0) {
        start("reference");
        const signal = AbortSignal.any([stream.signal, stop.signal]);
        const uploads = await Promise.all(referenceUrls.map((pageUrl) =>
          storeWebReferenceImage({ pageUrl, ...identity, signal })));
        referenceUrls.forEach((pageUrl, index) => references.set(pageUrl, uploads[index]));
        finish();
      }
      if (images.length === 0) {
        await chats.completeReply(assistantMessage.id, text);
      }
      for (const [position, image] of images.entries()) {
        start("prompt");
        const job = await queueImage({
          identity, turn, mask, image, position, assistantMessage, text,
          reference: image.referenceUrl ? references.get(image.referenceUrl) : upload,
          onPrompt: () => {
            finish();
            start(image.action === "generate" ? "generate_image" : "refine_image");
          },
        });
        finish();
        stream.send("image", {
          action: image.action,
          jobId: job.id,
          sourceJobId: image.action === "refine" ? turn.sourceJobId : null,
          prompt: image.prompt,
          status: job.status,
        });
      }
    } catch (err) {
      const failure = describeFailure(err, { disconnected: stream.signal.aborted, stopped: stop.signal.aborted });
      finish(failure.status);
      if (failure.code === "chat_failed") {
        context.log.error("Image chat turn failed:", { code: err?.code, status: err?.status });
      }
      await chats.endReply(assistantMessage.id, { ...failure, content: text });
      stream.send("error", { code: failure.code, message: failure.message });
    }
    await chats.recordActivity(assistantMessage.id, {
      steps,
      ...(reasoning && { reasoning }),
      ...(searches.size && { searches: [...searches.values()].map((search) =>
        search.status === "searching" ? { ...search, status: "failed" } : search
      ) }),
    });
    stream.send("done", { message: await chats.getMessage(assistantMessage.id) });
  } catch (err) {
    context.log.error("Image chat stream could not finish:", { code: err?.code });
    stream.send("error", { code: "chat_failed", message: "對話回覆失敗，請重新整理後再試" });
  } finally {
    activeTurns.delete(turn.turnId);
    stream.end();
  }
};

const methodNotAllowed = (req) => error("不支援的方法", "method_not_allowed", 405, req);

const handleCollection = async (context, req, method, identity) => {
  if (method === "GET") {
    context.res = ok(await chats.listChats({ ...identity, cursor: req.query?.cursor }), 200, req);
  } else if (method === "POST") {
    const settings = chats.validateSettings(req.body?.settings);
    context.res = ok(await chats.createChat({ ...identity, settings }), 201, req);
  } else {
    context.res = methodNotAllowed(req);
  }
};

const handleChat = async (context, req, method, owner) => {
  if (method === "GET") {
    const chat = await chats.requireChat(owner);
    const messages = await chats.listMessages({ chatId: owner.chatId });
    context.res = ok({ chat, messages: messages.items, nextBefore: messages.nextBefore }, 200, req);
  } else if (method === "DELETE") {
    await chats.deleteChat(owner);
    context.res = options(req);
  } else {
    context.res = methodNotAllowed(req);
  }
};

const handleChatAction = async (context, req, method, { owner, action, identity }) => {
  if (action === "messages" && method === "GET") {
    await chats.requireChat(owner);
    const before = chats.parseBefore(req.query?.before);
    context.res = ok(await chats.listMessages({ chatId: owner.chatId, before }), 200, req);
  } else if (action === "messages" && method === "POST") {
    await runTurn(context, { identity, owner, turn: chats.validateTurnRequest(req.body) });
  } else if (action === "state" && method === "PUT") {
    const state = chats.validateStateRequest(req.body);
    context.res = ok(await chats.saveChatState(owner, state), 200, req);
  } else {
    context.res = error("找不到 API", "not_found", 404, req);
  }
};

const handleStop = async (context, req, method, { owner, turnId }) => {
  if (method !== "POST") {
    context.res = methodNotAllowed(req);
    return;
  }
  const id = chats.requireUuid(turnId, "回合 ID ");
  const stopped = await chats.stopTurn(owner, id);
  activeTurns.get(id)?.abort();
  context.res = ok({ stopped }, 200, req);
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
    context.res = error("請求過於頻繁", "rate_limited", 429, req);
    return;
  }

  const { tenantId, userId } = await resolveIdentity(auth.user);
  if (!userId || !tenantId) {
    context.res = error("無法辨識使用者", "unauthorized", 401, req);
    return;
  }
  const identity = { tenantId, userId };
  const { id, action, turnId } = { ...context.bindingData, ...req.params };

  try {
    if (!id) {
      await handleCollection(context, req, method, identity);
      return;
    }
    const owner = { ...identity, chatId: chats.requireUuid(id, "對話 ID ") };
    if (turnId) {
      await handleStop(context, req, method, { owner, turnId });
    } else if (action) {
      await handleChatAction(context, req, method, { owner, action, identity });
    } else {
      await handleChat(context, req, method, owner);
    }
  } catch (err) {
    if (isKnownError(err)) {
      context.res = error(err.message, err.code, err.status, req);
      if (err.chat) context.res.body.chat = err.chat;
      return;
    }
    context.log.error("Image chat request failed:", { code: err?.code, status: err?.status });
    context.res = error("對話服務暫時無法使用", "chat_failed", 500, req);
  }
};

module.exports.activeTurns = activeTurns;
