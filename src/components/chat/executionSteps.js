export const searchSteps = (searches = []) => searches.map((search) => ({
  id: `search-${search.id}`,
  status: search.status === "searching" ? "running" : search.status,
  search,
}));

/** Rows for a queued job's progress snapshot, with its searches under the research step. */
export const jobSteps = ({ progress, labels, status, details = {} }) => {
  const current = progress.steps.indexOf(progress.step);
  const steps = status === "running" ? progress.steps : progress.steps.slice(0, current + 1);
  return steps.flatMap((id, index) => [
    {
      id,
      label: labels[id],
      status: index < current ? "completed" : index === current ? status : "pending",
      detail: index <= current ? details[id] : null,
    },
    ...(id === "researching" ? searchSteps(progress.searches) : []),
  ]);
};

const labels = {
  preferences: "取得偏好設定",
  analysis: "分析創作需求",
  remember_preference: "儲存偏好設定",
  reference: "取得參考圖片",
  prompt: "組合圖片提示詞",
  generate_image: "呼叫圖片生成工具",
  refine_image: "呼叫圖片修改工具",
};

const preparing = {
  generate_image: "正在準備生成圖片…",
  refine_image: "正在準備修改圖片…",
  remember_preference: "正在整理偏好設定…",
};

export function imageSteps({ input, images }) {
  const searches = searchSteps(input?.searches);
  const steps = [];
  for (const [index, { kind, status, preparing: tool }] of (input?.steps ?? []).entries()) {
    if (kind === "analysis") {
      steps.push(...searches);
      if (status === "running" && searches.some((search) => search.status === "running")) continue;
    }
    steps.push({
      id: `${kind}-${index}`,
      status,
      label: preparing[tool] ?? (status === "completed" ? `已${labels[kind]}` : labels[kind]),
    });
  }
  if (!input?.steps?.length) steps.push(...searches);
  images.forEach((image, index) => {
    const action = image.action === "refine" ? "修改" : "生成";
    const label = {
      queued: "圖片排隊中…",
      processing: `正在${action}圖片…`,
      succeeded: `已${action}圖片`,
      failed: `${action}圖片`,
    }[image.status];
    steps.push({
      id: image.jobId,
      status: image.status === "succeeded" ? "completed" : image.status === "failed" ? "failed" : "running",
      label: images.length > 1 ? `第 ${index + 1} 張 · ${label}` : label,
    });
  });
  return steps;
}
