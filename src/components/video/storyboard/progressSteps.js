// Labels for the steps a storyboard agent job reports (api/_shared/videoStoryboardProgress.js).
export const STORYBOARD_STEP_LABELS = {
  reading: "讀取文件",
  thinking: "AI 構思分鏡",
  writing: "AI 撰寫分鏡",
  checking: "檢查分鏡",
  images: "匯入參考圖",
};

export const shotCountLabel = (progress) => {
  const done = progress?.shotCount ?? progress?.shots?.length ?? 0;
  if (progress?.expectedShots) return `${done}／${progress.expectedShots} 幕`;
  return done ? `${done} 幕` : "";
};

export function storyboardSteps(progress, status) {
  if (!progress?.steps) return [];
  const current = progress.steps.indexOf(progress.step);
  const count = shotCountLabel(progress);
  const steps = status === "running" ? progress.steps : progress.steps.slice(0, current + 1);
  return steps.map((id, index) => ({
    id,
    label: STORYBOARD_STEP_LABELS[id],
    status: index < current ? "completed" : index === current ? status : "pending",
    detail: id === "writing" && count && index <= current ? `已完成 ${count}` : null,
  }));
}
