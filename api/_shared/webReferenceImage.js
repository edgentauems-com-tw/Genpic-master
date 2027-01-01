/**
 * Turns a web page the chat model found into a reference image.
 *
 * The page's representative image (Open Graph or Twitter card), or the URL
 * itself when it already serves an image, is downloaded through an agent that
 * refuses private and reserved addresses after DNS lookup, re-encoded, and
 * stored as a ready image upload owned by the user.
 */

const https = require("node:https");
const sharp = require("sharp");
const { Parser } = require("htmlparser2");
const { RequestFilteringHttpsAgent } = require("request-filtering-agent");
const { createReadyImageUpload } = require("./imageUploads");

const FETCH_DEADLINE_MS = 8_000;
const MAX_REDIRECTS = 3;
const MAX_PAGE_BYTES = 2 * 1024 * 1024;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_EDGE = 2048;
const MIN_IMAGE_EDGE = 64;
const MAX_INPUT_PIXELS = 40_000_000;
const RASTER_FORMATS = new Set(["jpeg", "png", "webp", "gif", "heif"]);
const IMAGE_META_KEYS = ["og:image:secure_url", "og:image", "og:image:url", "twitter:image", "twitter:image:src"];

const agent = new RequestFilteringHttpsAgent({ keepAlive: false });

class WebReferenceImageError extends Error {
  constructor(message) {
    super(message);
    this.name = "WebReferenceImageError";
    this.code = "reference_image_unavailable";
    this.status = 422;
  }
}

const hostOf = (url) => new URL(url).hostname.replace(/^www\./, "");

const unavailable = (url, reason) =>
  new WebReferenceImageError(`無法從 ${hostOf(url)} 取得參考圖片：${reason}`);

const contentTypeOf = (response) =>
  String(response.headers["content-type"] || "").split(";", 1)[0].trim().toLowerCase();

const request = (url, signal) =>
  new Promise((resolve, reject) => {
    const req = https.get(url, {
      agent,
      signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PixoraBot/1.0)",
        Accept: "text/html,application/xhtml+xml,image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8",
      },
    }, resolve);
    req.on("error", reject);
  });

/** GETs an HTTPS URL, following a few HTTPS redirects, and returns the final response. */
const open = async (url, signal) => {
  let current = url;
  for (let redirects = 0; ; redirects += 1) {
    if (new URL(current).protocol !== "https:") throw unavailable(url, "只接受 HTTPS 網址");
    let response;
    try {
      response = await request(current, signal);
    } catch (err) {
      if (signal?.aborted) throw err;
      throw unavailable(url, "連線失敗");
    }
    const { statusCode, headers } = response;
    if (statusCode >= 300 && statusCode < 400 && headers.location) {
      response.resume();
      if (redirects >= MAX_REDIRECTS) throw unavailable(url, "重新導向次數過多");
      current = new URL(headers.location, current).href;
      continue;
    }
    if (statusCode !== 200) {
      response.resume();
      throw unavailable(url, `網站回應 ${statusCode}`);
    }
    return { response, url: current };
  }
};

const readBody = async (response, maxBytes, url) => {
  const declared = Number(response.headers["content-length"]);
  if (declared > maxBytes) {
    response.destroy();
    throw unavailable(url, "檔案過大");
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of response) {
    total += chunk.length;
    if (total > maxBytes) {
      response.destroy();
      throw unavailable(url, "檔案過大");
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
};

/** Finds the page's representative image URL, resolved against the page URL. */
const findPageImage = (html, pageUrl) => {
  const found = new Map();
  const parser = new Parser({
    onopentag(name, attributes) {
      if (name !== "meta") return;
      const key = String(attributes.property || attributes.name || "").trim().toLowerCase();
      const content = String(attributes.content || "").trim();
      if (IMAGE_META_KEYS.includes(key) && content && !found.has(key)) found.set(key, content);
    },
  }, { decodeEntities: true });
  parser.write(html);
  parser.end();
  for (const key of IMAGE_META_KEYS) {
    if (!found.has(key)) continue;
    try {
      return new URL(found.get(key), pageUrl).href;
    } catch {
      // A malformed value; try the next key.
    }
  }
  return null;
};

const toReferenceImage = async (buffer, url) => {
  let image;
  let metadata;
  try {
    image = sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS });
    metadata = await image.metadata();
  } catch {
    throw unavailable(url, "不是可用的圖片");
  }
  if (!RASTER_FORMATS.has(metadata.format)) throw unavailable(url, "不支援的圖片格式");
  if (Math.min(metadata.width, metadata.height) < MIN_IMAGE_EDGE) throw unavailable(url, "圖片太小");
  return image
    .rotate()
    .resize({ width: MAX_IMAGE_EDGE, height: MAX_IMAGE_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();
};

const downloadImage = async (url, signal) => {
  const { response } = await open(url, signal);
  if (!contentTypeOf(response).startsWith("image/")) {
    response.resume();
    throw unavailable(url, "代表圖不是圖片");
  }
  return readBody(response, MAX_IMAGE_BYTES, url);
};

/** Returns the bytes of the image at `pageUrl` or of the page's representative image. */
const fetchReferenceBytes = async (pageUrl, signal) => {
  const page = await open(pageUrl, signal);
  const type = contentTypeOf(page.response);
  if (type.startsWith("image/")) return readBody(page.response, MAX_IMAGE_BYTES, pageUrl);
  if (type !== "text/html" && type !== "application/xhtml+xml") {
    page.response.resume();
    throw unavailable(pageUrl, "網頁類型不支援");
  }
  const html = (await readBody(page.response, MAX_PAGE_BYTES, pageUrl)).toString("utf8");
  const imageUrl = findPageImage(html, page.url);
  if (!imageUrl) throw unavailable(pageUrl, "網頁沒有代表圖");
  return downloadImage(imageUrl, signal);
};

/**
 * Fetches the representative image of `pageUrl` as WebP bytes. Fetching has
 * one overall deadline so a chat turn stays within the linked backend's
 * request limit.
 *
 * @param {{ pageUrl: string, signal?: AbortSignal }} params
 * @returns {Promise<Buffer>}
 * @throws {WebReferenceImageError} When no usable image can be fetched.
 */
const fetchWebReferenceImage = async ({ pageUrl, signal }) => {
  const deadline = AbortSignal.timeout(FETCH_DEADLINE_MS);
  let buffer;
  try {
    buffer = await fetchReferenceBytes(pageUrl, signal ? AbortSignal.any([signal, deadline]) : deadline);
  } catch (err) {
    if (err instanceof WebReferenceImageError || signal?.aborted) throw err;
    throw unavailable(pageUrl, deadline.aborted ? "連線逾時" : "下載中斷");
  }
  return toReferenceImage(buffer, pageUrl);
};

/**
 * Stores the representative image of `pageUrl` as the user's image upload.
 *
 * @param {{ pageUrl: string, tenantId: string, userId: string, signal?: AbortSignal }} params
 * @returns {Promise<{ id: string }>} The ready upload.
 * @throws {WebReferenceImageError} When no usable image can be fetched.
 */
const storeWebReferenceImage = async ({ pageUrl, tenantId, userId, signal }) => {
  const reference = await fetchWebReferenceImage({ pageUrl, signal });
  const id = await createReadyImageUpload({
    tenantId,
    userId,
    buffer: reference,
    contentType: "image/webp",
    fileName: `reference-${hostOf(pageUrl)}.webp`,
  });
  return { id };
};

module.exports = { WebReferenceImageError, fetchWebReferenceImage, findPageImage, storeWebReferenceImage };
