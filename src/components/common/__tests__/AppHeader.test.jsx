import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AppHeader from "../AppHeader";
import { Library, QuickCreate, Studio } from "@/components/icons";

const tabs = [
  { id: "general", label: "快速創作", icon: QuickCreate },
  { id: "create", label: "工作室", icon: Studio },
  { id: "library", label: "素材中心", icon: Library },
];

const user = { displayName: "Tony Lin", email: "tony@example.com" };

function renderHeader(props = {}) {
  const handlers = {
    onTabChange: vi.fn(),
    onOpenAdmin: vi.fn(),
    onLogin: vi.fn(),
    onLogout: vi.fn(),
  };
  render(
    <AppHeader
      tabs={tabs}
      activeTab="create"
      user={user}
      isAdmin={false}
      isLoading={false}
      {...handlers}
      {...props}
    />
  );
  return handlers;
}

describe("AppHeader", () => {
  afterEach(cleanup);

  it("filters commands by permission and supports keyboard selection and dismissal", async () => {
    const keyboard = userEvent.setup();
    const { onTabChange } = renderHeader();
    const trigger = screen.getByRole("button", { name: "開啟指令面板" });
    await keyboard.click(trigger);
    expect(screen.queryByRole("option", { name: "管理中心" })).toBeNull();
    await keyboard.type(screen.getByRole("combobox", { name: "搜尋指令" }), "素材{Enter}");
    expect(onTabChange).toHaveBeenCalledWith("library");
    expect(screen.queryByRole("dialog")).toBeNull();
    await keyboard.keyboard("{Control>}k{/Control}{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(onTabChange).toHaveBeenCalledOnce();
  });

  it("does not intercept composition or stack a palette over another dialog", async () => {
    renderHeader();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true, isComposing: true });
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "開啟選單" }));
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    expect(screen.queryByRole("dialog", { name: "指令面板" })).toBeNull();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("marks the active tab and switches tabs", async () => {
    const { onTabChange } = renderHeader();
    const nav = screen.getByRole("navigation", { name: "主要功能" });

    const active = within(nav).getByRole("button", { name: "工作室", pressed: true });
    expect(active.querySelector("svg")).toHaveAttribute("data-weight", "fill");
    expect(within(nav).getByRole("button", { name: "快速創作" }).querySelector("svg")).toHaveAttribute("data-weight", "regular");
    await userEvent.click(screen.getByRole("button", { name: "素材中心" }));
    expect(onTabChange).toHaveBeenCalledWith("library");
  });

  it("shows the admin shortcut only for admins", async () => {
    const { onOpenAdmin } = renderHeader({ isAdmin: true });

    await userEvent.click(screen.getByRole("button", { name: "管理中心" }));
    expect(onOpenAdmin).toHaveBeenCalled();
    cleanup();

    renderHeader();
    expect(screen.queryByRole("button", { name: "管理中心" })).not.toBeInTheDocument();
  });

  it("switches tabs and opens admin from the phone drawer", async () => {
    const { onTabChange, onOpenAdmin } = renderHeader({ isAdmin: true });

    await userEvent.click(screen.getByRole("button", { name: "開啟選單" }));
    const drawer = screen.getByRole("dialog", { name: "主要功能" });
    const current = within(drawer).getByRole("button", { name: "工作室", current: "page" });
    expect(current.querySelector("svg")).toHaveAttribute("data-weight", "fill");
    expect(within(drawer).getByRole("button", { name: "素材中心" }).querySelector("svg")).toHaveAttribute("data-weight", "regular");

    await userEvent.click(within(drawer).getByRole("button", { name: "素材中心" }));
    await waitFor(() => expect(onTabChange).toHaveBeenCalledWith("library"));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "主要功能" })).not.toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: "開啟選單" }));
    await userEvent.click(within(screen.getByRole("dialog", { name: "主要功能" })).getByRole("button", { name: "管理中心" }));
    await waitFor(() => expect(onOpenAdmin).toHaveBeenCalled());
  });

  it("opens the account menu with identity, theme and logout", async () => {
    const { onLogout } = renderHeader();

    await userEvent.click(screen.getByRole("button", { name: "帳號選單" }));
    expect(screen.getByText("tony@example.com")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /切換至(深|淺)色模式/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("menuitem", { name: "登出" }));
    expect(onLogout).toHaveBeenCalled();
  });

  it("shows a login button when signed out", async () => {
    const { onLogin } = renderHeader({ user: null });

    expect(screen.queryByRole("button", { name: "帳號選單" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "登入" }));
    expect(onLogin).toHaveBeenCalled();
  });
});
