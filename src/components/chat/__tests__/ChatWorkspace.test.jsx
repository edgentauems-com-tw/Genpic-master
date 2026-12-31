import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { LazyMotion, domAnimation } from "motion/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import ChatWorkspace from "../ChatWorkspace";

vi.mock("@/components/create/ImagePreview", () => ({
  default: ({ generatedImage }) => <img alt="畫布圖片" src={generatedImage} />,
}));

afterEach(cleanup);

function workspace() {
  const version = { id: "v1", imageUrl: "/v1.png" };
  const reply = {
    turnId: "turn", role: "assistant", status: "completed", content: "完成了",
    images: [{ jobId: version.id, status: "succeeded" }],
  };
  const chat = {
    chat: { id: "chat", title: "活動海報" }, messages: [reply], draft: "改成藍色",
    settings: { aspectRatio: "16:9", imageLanguage: "zh-TW", purpose: "infographic" },
    selectedVersion: version, selectedJobId: version.id, getVersion: () => version, selectVersion: vi.fn(),
    removeChat: vi.fn(), startNewChat: vi.fn(), saveStatus: "saved",
  };
  const layout = { mode: "image", active: true, isMobile: false, reportWorkspace: vi.fn() };
  const view = (changes) => (
    <LazyMotion features={domAnimation}>
      <ChatWorkspace chat={{ ...chat, ...changes }} layout={layout} savedStyles={[]} templates={[]} />
    </LazyMotion>
  );
  const { rerender } = render(view());
  return { chat, update: (changes) => rerender(view(changes)) };
}

describe("image conversation workspace", () => {
  it("stays inline on restore and generation, and opens a canvas only on request", async () => {
    const user = userEvent.setup();
    const { chat, update } = workspace();
    const canvas = () => screen.queryByRole("complementary", { name: "圖片預覽" });
    expect(canvas()).toBeNull();
    const pendingImage = { id: "job", images: [{ jobId: "v2", status: "processing" }] };
    update({ pendingImage });
    expect(canvas()).toBeNull();
    update({});
    await user.click(screen.getByRole("button", { name: "檢視圖片" }));
    expect(chat.selectVersion).toHaveBeenCalledWith("v1");
    expect(within(canvas()).getByRole("img")).toHaveAttribute("src", "/v1.png");
    await user.click(screen.getByRole("button", { name: "收合畫布" }));
    expect(canvas()).toBeNull();
    expect(screen.getByRole("textbox", { name: "訊息" })).toHaveValue("改成藍色");
    await user.click(screen.getByRole("button", { name: "查看圖片" }));
    await waitFor(() => expect(canvas()).toBeVisible());
    update({ chat: { id: "other", title: "下一張海報" } });
    expect(canvas()).toBeNull();
  });

  it("returns focus to the input when continuing from an inline image without opening a canvas", async () => {
    const user = userEvent.setup();
    const { chat } = workspace();
    await user.click(screen.getByRole("button", { name: "更多圖片選項" }));
    await user.click(screen.getByRole("menuitem", { name: "以這張圖繼續" }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: "訊息" })).toHaveFocus());
    expect(chat.selectVersion).toHaveBeenCalledWith("v1");
    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("groups chat tools and still requires confirmation before deleting", async () => {
    const user = userEvent.setup();
    const { chat } = workspace();
    expect(screen.queryByRole("button", { name: "刪除對話" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "更多對話選項" }));
    expect(screen.getByRole("menuitem", { name: "新對話" })).toBeEnabled();
    expect(screen.getByRole("menuitem", { name: "偏好記憶" })).toBeVisible();
    await user.click(screen.getByRole("menuitem", { name: "刪除對話" }));
    expect(chat.removeChat).not.toHaveBeenCalled();
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "刪除" }));
    expect(chat.removeChat).toHaveBeenCalledWith("chat");
  });
});
