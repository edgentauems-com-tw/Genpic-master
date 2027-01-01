import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DeckChatProposal from "../DeckChatProposal";
import { describeLayout, describeStyle } from "../pptTemplateCopy";

vi.mock("@/services/aiService", () => ({
  listPptTemplates: vi.fn().mockResolvedValue({ styles: [], layouts: [] }),
}));

afterEach(cleanup);

describe("pptTemplateCopy string-ID support", () => {
  it("resolves style and layout copy from either a string id or an option object", () => {
    expect(describeStyle("narrative-keynote").name).toBe("敘事型主題演講");
    expect(describeStyle({ id: "narrative-keynote" }).name).toBe("敘事型主題演講");
    expect(describeLayout("editorial_bleed").name).toBe("滿版大圖");
    expect(describeLayout({ id: "editorial_bleed", pageCount: 6 })).toMatchObject({
      name: "滿版大圖",
      meta: "6 種頁面版型",
    });
    expect(describeStyle("custom-style").name).toBe("custom-style");
  });
});

describe("DeckChatProposal", () => {
  const richProposal = {
    id: "proposal-pikachu",
    snapshot: {
      kind: "generate",
      reason: "角色文化專題適合以敘事節奏搭配重點視覺呈現",
      settings: {
        slideCount: 3,
        recipeId: "general",
        imageDensity: "key",
        styleId: "narrative-keynote",
        layoutId: "editorial_bleed",
        purpose: "完整介紹皮卡丘的設計與文化影響力",
        audience: "一般聽眾",
      },
      outline: {
        title: "認識皮卡丘：從電氣鼠到全球文化符號",
        summary: "從角色本質出發，依序拆解生態設計、進化機制與跨世代文化影響力。",
        slides: [
          {
            slideId: "s1",
            title: "從電氣鼠到全球文化符號",
            subtitle: "一隻原本不是主角的黃色身影，如何成為全球圖騰",
            frame: "cover-bleed",
            key_points: [],
            visual_plan: "高解析皮卡丘經典放電特寫，搭配簡潔黃黑撞色背景",
            speaker_notes: "開場先詢問現場聽眾對皮卡丘的第一印象，點出它並非初代預設主角。",
            needs_image: true,
            image_reference_url: "https://example.com/pikachu",
            image_reference_use: "redraw",
          },
          {
            slideId: "s2",
            title: "基礎檔案與生態機制",
            subtitle: "全國圖鑑 #0025 電屬性鼠寶可夢的核心設定",
            frame: "data-table",
            key_points: ["臉頰紅色電氣囊在睡眠時蓄電，受驚時瞬間放電"],
            table: {
              title: "三階段進化對照",
              headers: ["階段", "進化條件"],
              rows: [["皮丘", "初始"], ["皮卡丘", "親密度"], ["雷丘", "雷之石"]],
            },
            visual_plan: "左欄放基礎檔案、右欄以對照表整理三階段進化差異",
            speaker_notes: "補充皮卡丘會用電擊烤熟樹果再吃的生態冷知識。",
          },
          {
            slideId: "s3",
            title: "歷代人氣排行與市場份額",
            frame: "chart-bars",
            key_points: ["橫跨近三十年仍穩居全系列最具辨識度角色"],
            chart: {
              type: "column",
              title: "各區域周邊認知度",
              categories: ["日本", "北美", "歐洲"],
              series: [{ name: "認知度", values: [98, 92, 89] }],
            },
            needs_image: false,
          },
        ],
      },
    },
  };

  it("renders rich presentation outline details, resolved Chinese style/layout labels, badges, and guidance", () => {
    render(
      <DeckChatProposal
        proposal={richProposal}
        disabled={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        onAdjust={vi.fn()}
        onRemoveTemplate={vi.fn()}
      />
    );

    const card = screen.getByRole("region", { name: "簡報大綱" });
    expect(within(card).getByText("3 頁 · 重點配圖 · 敘事型主題演講 · 滿版大圖")).toBeTruthy();
    expect(within(card).getByText("從角色本質出發，依序拆解生態設計、進化機制與跨世代文化影響力。")).toBeTruthy();

    const list = within(card).getByRole("list", { name: "逐頁大綱" });
    expect(within(list).getByText("滿版封面")).toBeTruthy();
    expect(within(list).getByText("參考重繪")).toBeTruthy();
    expect(within(list).getByText("一隻原本不是主角的黃色身影，如何成為全球圖騰")).toBeTruthy();
    expect(within(list).getByText(/高解析皮卡丘經典放電特寫/)).toBeTruthy();
    expect(within(list).getByText(/開場先詢問現場聽眾對皮卡丘的第一印象/)).toBeTruthy();
    expect(within(list).getByText("資料表：三階段進化對照（階段 / 進化條件 · 3 列）")).toBeTruthy();
    expect(within(list).getByText("直條圖：各區域周邊認知度（日本、北美、歐洲）")).toBeTruthy();
  });

  it("toggles the settings adjustment disclosure cleanly", async () => {
    const user = userEvent.setup();
    render(
      <DeckChatProposal
        proposal={richProposal}
        disabled={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        onAdjust={vi.fn()}
        onRemoveTemplate={vi.fn()}
      />
    );

    const toggle = screen.getByRole("button", { name: "調整" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(screen.getByRole("button", { name: "收起" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "依設定更新大綱" })).toBeTruthy();
  });

  it("keeps edit proposals compact without non-edit slide badges or speaker notes", () => {
    render(
      <DeckChatProposal
        proposal={{
          id: "proposal-edit",
          snapshot: {
            kind: "edit",
            before: [{ slideId: "s1", title: "舊標題" }],
            changes: [{ slideId: "s1", type: "revise", instruction: "補強數據" }],
            outline: {
              title: "皮卡丘簡報",
              slides: [
                {
                  slideId: "s1",
                  title: "新標題",
                  subtitle: "不應出現在變更頁序",
                  frame: "cover-bleed",
                  visual_plan: "不應出現在變更頁序",
                  speaker_notes: "不應出現在變更頁序",
                },
              ],
            },
          },
        }}
        disabled={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        onAdjust={vi.fn()}
        onRemoveTemplate={vi.fn()}
      />
    );

    const list = screen.getByRole("list", { name: "套用後頁序" });
    expect(within(list).getByText("新標題")).toBeTruthy();
    expect(within(list).queryByText("滿版封面")).toBeNull();
    expect(within(list).queryByText(/不應出現在變更頁序/)).toBeNull();
  });
});
