/**
 * 版面骨架（frame）、圖表型態與配圖來源的繁體中文標籤。
 * 對齊 api/_shared/deckFrames.js 與 api/_shared/deckContract.js 的詞彙。
 */

export const FRAME_LABELS = Object.freeze({
  "cover-centered": "置中封面",
  "cover-bleed": "滿版封面",
  "toc-two-column": "雙欄目錄",
  "toc-image-side": "圖側目錄",
  "section-number": "序號章節頁",
  "section-bleed": "滿版章節頁",
  "content-bullets": "標題條列",
  "compare-2col": "並排比較",
  "kpi-three": "三欄數據",
  "timeline-horizontal": "水平時間軸",
  "process-vertical": "垂直流程",
  "matrix-2x2": "四格矩陣",
  "quote-hero": "大字引言",
  "text-image-split": "圖文分工",
  "chart-bars": "長條圖",
  "chart-donut": "環圈圖",
  "data-table": "資料表",
  "kpi-four": "四欄數據",
  "ending-statement": "結語",
  "ending-bleed": "滿版結語",
});

export const CHART_TYPE_LABELS = Object.freeze({
  column: "直條圖",
  bar: "橫條圖",
  line: "折線圖",
  pie: "圓餅圖",
  doughnut: "環圈圖",
  area: "面積圖",
});

export const describeFrame = (frameId) =>
  (typeof frameId === "string" && FRAME_LABELS[frameId]) || "";

export const describeChartType = (type) =>
  (typeof type === "string" && CHART_TYPE_LABELS[type.toLowerCase()]) || "圖表";

export const describeSlideAsset = (slide) => {
  if (!slide) return null;
  if (slide.source_image) return { kind: "source", label: "文件原圖" };
  if (slide.image_reference_url) {
    return slide.image_reference_use === "redraw"
      ? { kind: "web-redraw", label: "參考重繪" }
      : { kind: "web-original", label: "網頁實拍" };
  }
  if (slide.needs_image) return { kind: "ai", label: "AI 配圖" };
  return null;
};

export const summarizeSlideChart = (chart) => {
  if (!chart) return "";
  const label = describeChartType(chart.type);
  const categories = Array.isArray(chart.categories) ? chart.categories : [];
  const preview = categories.length > 0
    ? `${categories.slice(0, 4).join("、")}${categories.length > 4 ? "…" : ""}`
    : "";
  if (chart.title && preview) return `${label}：${chart.title}（${preview}）`;
  if (chart.title) return `${label}：${chart.title}`;
  return preview ? `${label}（${preview}）` : label;
};

export const summarizeSlideTable = (table) => {
  if (!table) return "";
  const headers = Array.isArray(table.headers) ? table.headers : [];
  const rowCount = Array.isArray(table.rows) ? table.rows.length : 0;
  const cols = headers.join(" / ");
  const detail = [cols, rowCount ? `${rowCount} 列` : ""].filter(Boolean).join(" · ");
  if (table.title && detail) return `資料表：${table.title}（${detail}）`;
  if (table.title) return `資料表：${table.title}`;
  return detail ? `資料表（${detail}）` : "資料表";
};
