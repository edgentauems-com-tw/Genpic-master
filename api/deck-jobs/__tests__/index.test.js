import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";

const require = createRequire(import.meta.url);
const auth = require("../../_shared/auth");
const identity = require("../../_shared/identity");
const rateLimit = require("../../_shared/rateLimit");
const jobs = require("../../_shared/deckJobs");
const sidecar = require("../../_shared/pptMasterClient");
const { DeckChatError } = require("../../_shared/deckChatPlan");
auth.requireAuth = vi.fn();
identity.resolveIdentity = vi.fn();
rateLimit.rateLimit = vi.fn();
jobs.createDeckJob = vi.fn();
sidecar.isConfigured = vi.fn();
const handler = require("../index");

const owner = { tenantId: randomUUID(), userId: randomUUID() };
const confirmation = { chatId: randomUUID(), proposalId: randomUUID(), baseVersionId: null, requestId: randomUUID(), revision: 2 };
const post = async (body) => {
  const context = {};
  await handler(context, { method: "POST", body, headers: {} });
  return context.res;
};

describe("deck job confirmation API", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    auth.requireAuth.mockResolvedValue({ user: {} });
    identity.resolveIdentity.mockResolvedValue(owner);
    rateLimit.rateLimit.mockReturnValue({ limited: false });
    sidecar.isConfigured.mockReturnValue(true);
    jobs.createDeckJob.mockResolvedValue({ id: randomUUID(), status: "queued", image_model_key: "catalog-model" });
  });

  it("uses the authenticated owner and returns the server-pinned model", async () => {
    const result = await post(confirmation);
    expect(result.status).toBe(202);
    expect(result.body).toMatchObject({ status: "queued", model: "catalog-model" });
    expect(jobs.createDeckJob).toHaveBeenCalledExactlyOnceWith({ ...owner, ...confirmation });
  });

  it.each([
    { topic: "直接生成", slideCount: 8 },
    { ...confirmation, model: "untrusted" },
    { ...confirmation, documentUrl: "https://example.com/file.pdf" },
    { ...confirmation, baseVersionId: undefined },
    { ...confirmation, revision: -1 },
  ])("rejects invalid or direct generation requests before admission: %j", async (body) => {
    expect((await post(body)).status).toBe(400);
    expect(jobs.createDeckJob).not.toHaveBeenCalled();
  });

  it("surfaces stale confirmations as conflicts", async () => {
    jobs.createDeckJob.mockRejectedValue(new DeckChatError("已過期", "deck_conflict", 409));
    expect((await post(confirmation)).status).toBe(409);
  });
});
