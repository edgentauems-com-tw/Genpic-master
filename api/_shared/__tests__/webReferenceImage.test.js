import { afterEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";
import { EventEmitter } from "node:events";
import { Readable } from "node:stream";

const require = createRequire(import.meta.url);
const https = require("node:https");
const sharp = require("sharp");
const imageUploads = require("../imageUploads");
imageUploads.createReadyImageUpload = vi.fn();
const { WebReferenceImageError, findPageImage, storeWebReferenceImage } = require("../webReferenceImage");

const owner = { tenantId: "tenant-1", userId: "user-1" };

/** Serves canned responses by URL through a stubbed `https.get`. */
const serve = (routes) => vi.spyOn(https, "get").mockImplementation((url, _options, callback) => {
  const { status = 200, headers = {}, body = "" } = routes[url] ?? { status: 404 };
  const response = Readable.from([Buffer.from(body)]);
  Object.assign(response, { statusCode: status, headers });
  const request = new EventEmitter();
  request.destroy = vi.fn();
  queueMicrotask(() => callback(response));
  return request;
});

describe("web reference images", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    imageUploads.createReadyImageUpload.mockReset();
  });

  it("finds the representative image in page metadata", () => {
    const html = `<head>
      <meta name="twitter:image" content="https://cdn.example.com/card.png">
      <meta content="/img/hero.jpg?a=1&amp;b=2" property="og:image">
    </head>`;
    expect(findPageImage(html, "https://example.com/post/1")).toBe("https://example.com/img/hero.jpg?a=1&b=2");
    expect(findPageImage("<p>no card</p>", "https://example.com/")).toBeNull();
  });

  it("stores the page's representative image as the user's upload", async () => {
    const png = await sharp({ create: { width: 320, height: 200, channels: 4, background: "#f00" } }).png().toBuffer();
    serve({
      "https://example.com/character": { status: 301, headers: { location: "/wiki/character" } },
      "https://example.com/wiki/character": {
        headers: { "content-type": "text/html; charset=utf-8" },
        body: '<meta property="og:image" content="https://cdn.example.com/character.png">',
      },
      "https://cdn.example.com/character.png": { headers: { "content-type": "image/png" }, body: png },
    });
    imageUploads.createReadyImageUpload.mockResolvedValue("upload-1");

    await expect(storeWebReferenceImage({ pageUrl: "https://example.com/character", ...owner }))
      .resolves.toEqual({ id: "upload-1" });
    const stored = imageUploads.createReadyImageUpload.mock.calls[0][0];
    expect(stored).toMatchObject({ ...owner, contentType: "image/webp", fileName: "reference-example.com.webp" });
    expect(await sharp(stored.buffer).metadata()).toMatchObject({ format: "webp", width: 320, height: 200 });
  });

  it.each([
    [{ "https://example.com/": { headers: { "content-type": "text/html" }, body: "<p>none</p>" } }, "網頁沒有代表圖"],
    [{ "https://example.com/": { headers: { "content-type": "image/svg+xml" }, body: "<svg/>" } }, "不是可用的圖片"],
    [{ "https://example.com/": { status: 302, headers: { location: "http://example.com/" } } }, "只接受 HTTPS 網址"],
    [{ "https://example.com/": { status: 403 } }, "網站回應 403"],
  ])("reports a source without a usable image %#", async (routes, reason) => {
    serve(routes);
    await expect(storeWebReferenceImage({ pageUrl: "https://example.com/", ...owner }))
      .rejects.toThrow(new WebReferenceImageError(`無法從 example.com 取得參考圖片：${reason}`));
    expect(imageUploads.createReadyImageUpload).not.toHaveBeenCalled();
  });

  it("refuses to connect to private addresses", async () => {
    await expect(storeWebReferenceImage({ pageUrl: "https://169.254.169.254/metadata", ...owner }))
      .rejects.toBeInstanceOf(WebReferenceImageError);
    await expect(storeWebReferenceImage({ pageUrl: "https://127.0.0.1/", ...owner }))
      .rejects.toBeInstanceOf(WebReferenceImageError);
  });
});
