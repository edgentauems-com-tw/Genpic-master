import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const db = require("../db");
const blobStorage = require("../blobStorage");
const foundryFal = require("../foundryFal");
const videoModels = require("../videoModels");
const videoPolicy = require("../videoPolicy");
const videoRenderClient = require("../videoRenderClient");

db.query = vi.fn();
blobStorage.uploadGeneratedStream = vi.fn();
blobStorage.downloadGeneratedImage = vi.fn();
foundryFal.getVideoRequestStatus = vi.fn();
foundryFal.getVideoResult = vi.fn();
foundryFal.downloadVideoResult = vi.fn();
foundryFal.submitVideo = vi.fn();
videoModels.resolveVideoModel = vi.fn();
videoModels.withVideoModelTransaction = vi.fn((_tenantId, action) => action(db));
videoPolicy.ensureVideoSettings = vi.fn();
videoRenderClient.extractLastFrame = vi.fn();

const { processNextVideoJob, startVideoJobWorker } = require("../videoJobs");
const { VideoRenderError } = videoRenderClient;

let claimed = null;
const claim = (job) => {
  claimed = {
    id: "j1",
    tenant_id: "t",
    user_id: "u",
    model_key: "kling",
    status: "processing",
    lock_version: 2,
    attempts: 1,
    provider_request_id: "r1",
    result_blob_name: null,
    previous_job_id: null,
    ...job,
  };
};

const respond = (routes) =>
  db.query.mockImplementation(async (sql) => {
    if (sql.includes("RETURNING jobs.*")) return { rows: claimed ? [claimed] : [] };
    const route = routes.find(([pattern]) => sql.includes(pattern));
    return route ? route[1] : { rowCount: 1, rows: [] };
  });

const lastUpdate = () => db.query.mock.calls.at(-1);

beforeEach(() => {
  vi.clearAllMocks();
  claimed = null;
  videoModels.resolveVideoModel.mockResolvedValue({ family: "kling-v3-pro" });
  videoPolicy.ensureVideoSettings.mockResolvedValue({ submitsPerMinute: 5 });
  foundryFal.getVideoResult.mockResolvedValue({});
  foundryFal.downloadVideoResult.mockResolvedValue({ stream: "stream", size: 10 });
  blobStorage.uploadGeneratedStream.mockResolvedValue({
    blobName: "videos/jobs/j1/2.mp4",
    contentType: "video/mp4",
    size: 10,
  });
});

describe("video job worker", () => {
  it("records the video, then extracts the last frame a chained segment waits on", async () => {
    claim({ phase: "polling" });
    foundryFal.getVideoRequestStatus.mockResolvedValue("COMPLETED");
    respond([["previous_job_id = $1 LIMIT 1", { rows: [{}] }]]);
    videoRenderClient.extractLastFrame.mockResolvedValue({ blobName: "videos/jobs/j1/2-last.png" });

    await processNextVideoJob();

    expect(videoRenderClient.extractLastFrame).toHaveBeenCalledWith({
      videoBlobName: "videos/jobs/j1/2.mp4",
      frameBlobName: "videos/jobs/j1/2-last.png",
    });
    const [, values] = db.query.mock.calls.find(([sql]) => sql.includes("status = 'succeeded', phase = 'completed'"));
    expect(values).toEqual(["j1", 2, "videos/jobs/j1/2-last.png"]);
    expect(lastUpdate()[0]).toContain("INSERT INTO video_renders");
  });

  it("retries a failed frame extraction without downloading the video again", async () => {
    claim({ phase: "storing", result_blob_name: "videos/jobs/j1/1.mp4" });
    respond([["previous_job_id = $1 LIMIT 1", { rows: [{}] }]]);
    videoRenderClient.extractLastFrame.mockRejectedValue(
      new VideoRenderError("影片處理服務暫時無法使用", "video_render_failed", { retryable: true })
    );

    await processNextVideoJob();

    expect(foundryFal.getVideoResult).not.toHaveBeenCalled();
    expect(videoRenderClient.extractLastFrame).toHaveBeenCalledWith(
      expect.objectContaining({ videoBlobName: "videos/jobs/j1/1.mp4" })
    );
    const [sql, values] = lastUpdate();
    expect(sql).toContain("phase = 'storing'");
    expect(values).toContain("retrying");
  });

  it("fails a chained segment whose previous frame is missing", async () => {
    claim({ phase: "submitting", mode: "i2v", previous_job_id: "j0", storyboard: {} });
    respond([
      ["result_blob_name, last_frame_blob_name", { rows: [] }],
    ]);

    await processNextVideoJob();

    const [sql, values] = lastUpdate();
    expect(sql).toContain("status = 'failed'");
    expect(values).toEqual(["j1", 2, "previous_frame_missing", "找不到上一段影片的最後一格畫面"]);
  });

  it("extracts and records the last frame a reused predecessor never had", async () => {
    claim({ phase: "submitting", mode: "i2v", previous_job_id: "j0", storyboard: {} });
    respond([
      ["result_blob_name, last_frame_blob_name", {
        rows: [{ id: "j0", result_blob_name: "videos/jobs/j0/1.mp4", last_frame_blob_name: null }],
      }],
    ]);
    videoRenderClient.extractLastFrame.mockResolvedValue({ blobName: "videos/jobs/j0/last.png" });
    blobStorage.downloadGeneratedImage.mockRejectedValue(new Error("stop"));

    await processNextVideoJob();

    expect(videoRenderClient.extractLastFrame).toHaveBeenCalledWith({
      videoBlobName: "videos/jobs/j0/1.mp4",
      frameBlobName: "videos/jobs/j0/last.png",
    });
    const record = db.query.mock.calls.find(([sql]) => sql.includes("SET last_frame_blob_name = $2"));
    expect(record[0]).toContain("last_frame_blob_name IS NULL");
    expect(record[1]).toEqual(["j0", "videos/jobs/j0/last.png"]);
    expect(blobStorage.downloadGeneratedImage).toHaveBeenCalledWith({ blobName: "videos/jobs/j0/last.png" });
  });

  it("never dispatches after losing its lease during preparation", async () => {
    claim({ phase: "submitting", mode: "t2v", storyboard: {
      title: "路口", global: {}, shots: [{ id: "s1", duration: 3, script: "過馬路" }],
    } });
    respond([["UPDATE video_generation_jobs SET locked_at", { rowCount: 0 }]]);
    await processNextVideoJob();
    expect(db.query.mock.calls.some(([sql]) => sql.includes("UPDATE video_generation_jobs SET locked_at"))).toBe(true);
    expect(foundryFal.submitVideo).not.toHaveBeenCalled();
  });

  it("keeps three worker slots and refills a free slot without waiting for slower work", async () => {
    vi.useFakeTimers();
    try {
      claim({ phase: "polling" });
      respond([]);
      const release = [];
      foundryFal.getVideoRequestStatus.mockImplementation(() => new Promise((resolve) => release.push(resolve)));
      startVideoJobWorker();
      await vi.advanceTimersByTimeAsync(8000);
      expect(release).toHaveLength(3);
      release.shift()("IN_PROGRESS");
      await vi.advanceTimersByTimeAsync(8000);
      expect(foundryFal.getVideoRequestStatus).toHaveBeenCalledTimes(4);
      release.forEach((resolve) => resolve("IN_PROGRESS"));
    } finally {
      vi.useRealTimers();
    }
  });
});