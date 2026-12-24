import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../config", () => ({
  AUTH_BYPASS: false,
}));

import {
  apiDelete,
  apiGet,
  apiGetBlob,
  apiPost,
  AuthExpiredError,
  setAuthExpiredHandler,
  setCsrfToken,
} from "../apiClient";

const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  text: vi.fn().mockResolvedValue(JSON.stringify(body)),
});

describe("apiClient", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
    setAuthExpiredHandler(null);
    setCsrfToken(null);
  });

  it("apiGet uses the server session cookie", async () => {
    global.fetch.mockResolvedValue(jsonResponse({ status: "ok" }));

    await expect(apiGet("/health")).resolves.toEqual({ status: "ok" });

    expect(global.fetch).toHaveBeenCalledWith(
      "/health",
      expect.objectContaining({
        method: "GET",
        credentials: "include",
      })
    );
    expect(global.fetch.mock.calls[0][1].headers).not.toHaveProperty("X-Auth-Token");
  });

  it.each([
    ["JavaScript", "module.exports = async () => {};"],
    ["HTML", "<!doctype html><html><body>Pixora</body></html>"],
    ["malformed JSON", '{"styles":'],
    ["an empty body", ""],
  ])("rejects a successful response containing %s instead of JSON", async (_type, body) => {
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      text: vi.fn().mockResolvedValue(body),
    });

    await expect(apiGet("/api/styles")).rejects.toThrow(
      "API 回應格式錯誤，請確認後端服務與 API 路由設定。"
    );
  });

  it("preserves JSON arrays and null responses", async () => {
    const styles = [{ id: "style-1", name: "紙感插畫" }];
    global.fetch
      .mockResolvedValueOnce(jsonResponse(styles))
      .mockResolvedValueOnce(jsonResponse(null));

    await expect(apiGet("/api/styles")).resolves.toEqual(styles);
    await expect(apiGet("/api/line-config")).resolves.toBeNull();
  });

  it("keeps binary downloads separate from JSON parsing", async () => {
    const file = new Blob(["presentation"]);
    const response = {
      ok: true,
      status: 200,
      blob: vi.fn().mockResolvedValue(file),
      text: vi.fn(),
    };
    global.fetch.mockResolvedValue(response);

    await expect(apiGetBlob("/api/deck-jobs/job-1/download")).resolves.toBe(file);
    expect(response.text).not.toHaveBeenCalled();
  });

  it("apiPost includes the in-memory CSRF token", async () => {
    setCsrfToken("csrf-token");
    global.fetch.mockResolvedValue(jsonResponse({ id: 1 }));

    await expect(apiPost("/styles", { name: "Style" })).resolves.toEqual({ id: 1 });

    expect(global.fetch.mock.calls[0][1].headers).toEqual(
      expect.objectContaining({
        "Content-Type": "application/json",
        "X-CSRF-Token": "csrf-token",
      })
    );
  });

  it("rejects mutating requests when the session CSRF token is missing", async () => {
    await expect(apiPost("/styles", { name: "Style" })).rejects.toBeInstanceOf(
      AuthExpiredError
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("notifies the auth context when the server returns 401", async () => {
    const onExpired = vi.fn();
    setCsrfToken("csrf-token");
    setAuthExpiredHandler(onExpired);
    global.fetch.mockResolvedValue(jsonResponse({ error: { message: "expired" } }, 401));

    await expect(apiGet("/me")).rejects.toBeInstanceOf(AuthExpiredError);
    expect(onExpired).toHaveBeenCalledOnce();
  });

  it("apiDelete supports no-content responses", async () => {
    setCsrfToken("csrf-token");
    global.fetch.mockResolvedValue({
      ok: true,
      status: 204,
      text: vi.fn(),
    });

    await expect(apiDelete("/styles/1")).resolves.toBeNull();
  });
});
