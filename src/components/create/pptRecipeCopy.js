/**
 * 敘事配方的前端文案。建議頁數、配圖密度與風格只存在於後端 `deckRecipes.js`，
 * 由規劃模型參考；兩邊只共用一份 id 清單。
 */
export const DECK_RECIPE_OPTIONS = [
  {
    id: "general",
    name: "不指定",
    description: "由 AI 依素材自行決定章節結構",
  },
  {
    id: "pitch-deck",
    name: "投資提案",
    description: "問題、方案、市場、商業模式、團隊、資金用途",
  },
  {
    id: "business-review",
    name: "營運回顧",
    description: "期間總結、指標對照、達標與落差、下期行動",
  },
  {
    id: "product-launch",
    name: "產品發表",
    description: "痛點、產品登場、核心價值、亮點、定價與行動",
  },
  {
    id: "training",
    name: "教育訓練",
    description: "大綱、學習目標、概念、操作步驟、練習與回顧",
  },
  {
    id: "research-report",
    name: "研究分析",
    description: "問題意識、方法、發現、洞察、限制與結論",
  },
  {
    id: "project-proposal",
    name: "專案提案",
    description: "現況、目標、方案、資源、時程、風險與決策",
  },
];

export const DEFAULT_RECIPE_ID = "general";

export const describeRecipe = (recipeId) =>
  DECK_RECIPE_OPTIONS.find((option) => option.id === recipeId) || DECK_RECIPE_OPTIONS[0];
