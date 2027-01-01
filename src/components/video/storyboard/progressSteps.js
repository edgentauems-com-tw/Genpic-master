import { jobSteps } from "@/components/chat/executionSteps";

// Labels for the steps a storyboard agent job reports (api/_shared/videoStoryboardAgent.js).
export const STORYBOARD_STEP_LABELS = {
  reading: "讀取文件",
  researching: "確認所需資料",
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
  const count = shotCountLabel(progress);
  return jobSteps({
    progress, status, labels: STORYBOARD_STEP_LABELS, details: { writing: count && `已完成 ${count}` },
  });
}
