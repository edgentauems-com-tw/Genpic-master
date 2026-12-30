// 用法：node verify-create.mjs <baseUrl> <outDir>
// 以 Edge 開啟創作頁（AUTH_BYPASS），輸入提示詞，並在桌面與手機寬度截圖、檢查橫向溢出。
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");

const [baseUrl = "http://localhost:5199", outDir = "./evidence"] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "msedge" });
const results = [];
try {
  for (const [name, viewport] of [
    ["desktop", { width: 1440, height: 900 }],
    ["mobile", { width: 390, height: 844 }],
  ]) {
    const page = await browser.newPage({ viewport });
    await page.goto(baseUrl, { waitUntil: "networkidle" });
    const textarea = page.getByRole("textbox").first();
    await textarea.waitFor({ timeout: 15000 });
    await page.screenshot({ path: `${outDir}/${name}-empty.png` });

    await textarea.fill("一張介紹咖啡沖煮步驟的資訊圖表");
    await page.screenshot({ path: `${outDir}/${name}-filled.png` });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    results.push({ viewport: name, textareaValue: await textarea.inputValue(), horizontalOverflow: overflow });
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify(results, null, 2));
if (results.some((r) => r.horizontalOverflow || !r.textareaValue)) process.exit(1);
