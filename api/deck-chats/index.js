const { ok, error, options } = require("../_shared/http");
const { requireAuth } = require("../_shared/auth");
const { rateLimit } = require("../_shared/rateLimit");
const { resolveIdentity } = require("../_shared/identity");
const { isConfigured } = require("../_shared/pptMasterClient");
const { UUID, SETTINGS, DeckChatError, mergeSettings } = require("../_shared/deckChatPlan");
const { readCurrent, createChat, enqueueTurn, updateChat, deleteChat } = require("../_shared/deckChats");

const validId = (value) => typeof value === "string" && UUID.test(value);
const badRequest = () => new DeckChatError("簡報對話請求格式無效", "bad_request");

module.exports = async (context, req) => {
  const { method } = req;
  if (method === "OPTIONS") { context.res = options(req); return; }
  const auth = await requireAuth(context, req);
  if (!auth) return;
  if (rateLimit(req, auth.user).limited) {
    context.res = error("請求過於頻繁，請稍後再試", "rate_limited", 429, req);
    return;
  }
  const identity = await resolveIdentity(auth.user);
  if (!identity.tenantId || !identity.userId) {
    context.res = error("無法辨識使用者", "unauthorized", 401, req);
    return;
  }
  const { id: chatId, action } = req.params || {};
  const body = req.body || {};
  try {
    if (method === "GET") {
      context.res = ok({ chat: await readCurrent(identity) }, 200, req);
    } else if (method === "POST" && !chatId) {
      if (body.replaces != null && !validId(body.replaces)) throw badRequest();
      context.res = ok(await createChat({ ...identity, replaces: body.replaces }), 201, req);
    } else if (method === "DELETE" && validId(chatId) && !action) {
      await deleteChat({ ...identity, chatId });
      context.res = options(req);
    } else if (method === "POST" && validId(chatId)) {
      const { revision } = body;
      if (!Number.isInteger(revision) || revision < 0) throw badRequest();
      const input = { ...identity, chatId, revision };
      if (action === "messages") {
        if (!isConfigured()) throw new DeckChatError("PPT Master 服務尚未設定", "service_unavailable", 503);
        const { requestId, sourceUploadId, templateUploadId, selection, regenerate, settings, retryTurnId } = body;
        const hasTemplate = Object.hasOwn(body, "templateUploadId");
        const text = typeof body.text === "string" ? body.text.trim() : "";
        if (!validId(requestId) || text.length > 2000 || (!text && !sourceUploadId && !hasTemplate && !regenerate && !settings && !retryTurnId) ||
            (retryTurnId != null && (!validId(retryTurnId) || text || sourceUploadId || hasTemplate || selection || regenerate || settings)) ||
            (templateUploadId != null && !validId(templateUploadId)) ||
            (sourceUploadId != null && !validId(sourceUploadId)) ||
            (selection != null && !validId(selection)) || (regenerate != null && typeof regenerate !== "boolean") ||
            (body.text != null && typeof body.text !== "string") ||
            (settings != null && (typeof settings !== "object" || Array.isArray(settings) ||
              !Object.keys(settings).length || Object.keys(settings).some((key) => !SETTINGS.includes(key))))) throw badRequest();
        if (settings) mergeSettings(settings);
        context.res = ok(await enqueueTurn({ ...input, requestId,
          request: { text, sourceUploadId: sourceUploadId?.toLowerCase(), selection, regenerate, settings, retryTurnId,
            ...(hasTemplate && { templateUploadId: templateUploadId?.toLowerCase() ?? null }) },
        }), 202, req);
      } else if (action === "cancel" && validId(body.proposalId)) {
        context.res = ok(await updateChat({ ...input, proposalId: body.proposalId }), 200, req);
      } else if (action === "restore" && validId(body.versionId)) {
        context.res = ok(await updateChat({ ...input, versionId: body.versionId }), 200, req);
      } else {
        throw badRequest();
      }
    } else {
      throw badRequest();
    }
  } catch (failure) {
    if (!(failure instanceof DeckChatError)) {
      console.error("[deck-chats] Request failed:", { code: failure?.code });
    }
    context.res = failure instanceof DeckChatError
      ? error(failure.message, failure.code, failure.status, req)
      : error("無法更新簡報對話，請稍後重試", "deck_chat_failed", 500, req);
  }
};
