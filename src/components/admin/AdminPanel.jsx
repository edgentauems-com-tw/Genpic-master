import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Close,
  Cpu,
  Film,
  Library,
  Loading,
  Palette,
  Photo,
  Search,
  ShieldCheck,
  Trash,
  UserCheck,
  UserX,
  Users,
  ZoomIn,
} from "@/components/icons";
import PixoraWordmark from "@/components/icons/PixoraWordmark";
import AccountMenu from "@/components/common/AccountMenu";
import CommandPalette from "@/components/common/CommandPalette";
import SegmentedTabs from "@/components/common/SegmentedTabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { cn } from "@/lib/utils";
import { HISTORY_SOURCE_LABELS, getHistorySourceLabel } from "@/lib/historySource";
import ImageLightbox from "../common/ImageLightbox";
import { AnimatePresence } from "motion/react";
import AiModelSettings from "./models/AiModelSettings";
import AdminTable from "./AdminTable";
import VideoUsageReport from "./VideoUsageReport";
import UserFilterSelect from "./UserFilterSelect";
import useAuth from "../../hooks/useAuth";
import {
  deleteAdminStyle,
  getAdminHistoryImage,
  getAdminHistoryVideo,
  getAdminStylePreview,
  listAdminHistory,
  listAdminStyles,
  listAdminUsers,
  listAdminUserOptions,
  updateAdminUserRole,
  updateAdminUserStatus,
  updateAdminUserVideoAccess,
} from "../../services/adminService";

const SECTIONS = [
  { id: "users", label: "使用者", icon: Users },
  { id: "history", label: "生成紀錄", icon: Photo },
  { id: "video-usage", label: "影片用量", icon: Film },
  { id: "models", label: "AI 模型", icon: Cpu },
  { id: "styles", label: "風格庫", icon: Palette },
];

const COMPACT_SELECT_CLASS = "h-11 w-auto min-w-24 gap-2 rounded-lg px-3 text-sm lg:h-9 lg:text-xs";

const ROLE_OPTIONS = [
  { value: "admin", label: "管理員" },
  { value: "editor", label: "編輯者" },
  { value: "viewer", label: "檢視者" },
];

const USER_SEARCH_DEBOUNCE_MS = 300;

/** Entra ID and Google accounts get their own filter; unknown providers only surface when present. */
const PROVIDER_FILTERS = [
  { id: "entra", label: "Entra ID" },
  { id: "google", label: "Google" },
  { id: "unknown", label: "未記錄" },
];

const providerLabel = (authProvider) =>
  PROVIDER_FILTERS.find((group) => group.id === authProvider)?.label || "—";

const formatDate = (value) => {
  if (!value?.seconds) return "—";
  return new Date(value.seconds * 1000).toLocaleString("zh-TW");
};

const DEFAULT_USER_PAGE_SIZE = 10;
const USER_PAGE_SIZE_OPTIONS = [10, 25, 50];
const EMPTY_PAGINATION = {
  page: 1,
  pageSize: DEFAULT_USER_PAGE_SIZE,
  total: 0,
  totalPages: 1,
};

const normalizePaginatedData = (data, fallbackPageSize = DEFAULT_USER_PAGE_SIZE) => {
  if (Array.isArray(data)) {
    return {
      items: data,
      pagination: {
        ...EMPTY_PAGINATION,
        pageSize: data.length || fallbackPageSize,
        total: data.length,
      },
    };
  }

  return {
    items: data?.items || [],
    pagination: {
      ...EMPTY_PAGINATION,
      pageSize: fallbackPageSize,
      ...(data?.pagination || {}),
    },
  };
};

const PageSizeSelect = ({ value, onChange, disabled, ariaLabel }) => (
  <label className="flex items-center gap-2 whitespace-nowrap text-xs text-muted-foreground">
    <span>每頁顯示</span>
    <SelectField
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      className={COMPACT_SELECT_CLASS}
      aria-label={ariaLabel}
      options={USER_PAGE_SIZE_OPTIONS.map((pageSize) => ({ value: pageSize, label: `${pageSize} 項` }))}
    />
  </label>
);

const adminImageCache = new Map();

const loadAdminImage = async (id, fetcher) => {
  if (adminImageCache.has(id)) return adminImageCache.get(id);
  const data = await fetcher(id);
  const imageUrl = data?.imageUrl || "";
  adminImageCache.set(id, imageUrl);
  return imageUrl;
};

const AdminRemoteImage = ({ id, fetcher, alt, width, height, className, placeholderClassName }) => {
  const [source, setSource] = useState(() => adminImageCache.get(id) || "");
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadAdminImage(id, fetcher)
      .then((imageUrl) => {
        if (cancelled) return;
        setSource(imageUrl);
        setHasFailed(false);
      })
      .catch(() => {
        if (!cancelled) setHasFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id, fetcher]);

  if (hasFailed) {
    return (
      <span className={cn(placeholderClassName, "flex items-center justify-center bg-muted text-[10px] text-muted-foreground")}>
        載入失敗
      </span>
    );
  }

  if (!source) {
    return (
      <span
        className={cn(placeholderClassName, "block animate-pulse bg-muted motion-reduce:animate-none")}
        aria-hidden="true"
      />
    );
  }

  return <img src={source} alt={alt} width={width} height={height} className={className} />;
};

const AdminTablePagination = ({ pagination, itemLabel, isRefreshing, onPageChange }) => {
  if (pagination.total <= 0) return null;

  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <p className="tabular-nums">
        顯示 {(pagination.page - 1) * pagination.pageSize + 1}–
        {Math.min(pagination.page * pagination.pageSize, pagination.total)}
        {itemLabel}，共 {pagination.total}{itemLabel}
      </p>
      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={isRefreshing || pagination.page <= 1}
          aria-label={`上一頁${itemLabel}`}
          className="h-9 w-9"
        >
          <ChevronLeft className="icon-sm" aria-hidden="true" />
        </Button>
        <span className="min-w-20 text-center tabular-nums">
          第 {pagination.page} / {pagination.totalPages} 頁
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={isRefreshing || pagination.page >= pagination.totalPages}
          aria-label={`下一頁${itemLabel}`}
          className="h-9 w-9"
        >
          <ChevronRight className="icon-sm" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
};

const VideoAccessSwitch = ({ checked, label, ariaLabel, disabled, onToggle }) => (
  <label className={cn("inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-sm lg:min-h-0 lg:text-xs", disabled && "text-muted-foreground")}>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        checked ? "bg-primary" : "bg-input"
      )}
    >
      <span className={cn("size-4 rounded-full bg-background shadow-sm transition-transform", checked ? "translate-x-4" : "translate-x-0.5")} />
    </button>
    <span aria-hidden="true">{label}</span>
  </label>
);

const AdminHeader = ({ user, onBack, onLogout, commands, children }) => (
  <header className="relative shrink-0 bg-background pt-[env(safe-area-inset-top)] text-foreground lg:glass-chrome lg:border-x-0 lg:border-t-0">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 px-3 lg:h-14 lg:grid-cols-[minmax(0,1fr)_auto_minmax(max-content,1fr)] lg:px-6">
      <div className="flex h-12 min-w-0 items-center gap-2 lg:h-auto">
        <PixoraWordmark />
        <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-muted-foreground">
          <span aria-hidden="true">/</span>
          <ShieldCheck className="icon-sm hidden shrink-0 text-primary lg:block" aria-hidden="true" />
          <span className="truncate text-foreground">管理中心</span>
        </span>
      </div>
      <div className="col-span-2 row-start-2 min-w-0 pb-2 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:pb-0">
        {children}
      </div>
      <div className="flex min-w-0 items-center gap-2 justify-self-end lg:col-start-3 lg:row-start-1">
        {commands}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onBack}
          aria-label="返回創作平台"
          className="h-11 shrink-0 gap-2 rounded-lg text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground lg:h-9"
        >
          <ArrowLeft className="icon-sm" aria-hidden="true" />
          <span className="hidden xl:inline">返回創作</span>
        </Button>
        <span aria-hidden="true" className="hidden h-5 w-px bg-border sm:block" />
        <AccountMenu user={user} onLogout={onLogout} />
      </div>
    </div>
  </header>
);

export default function AdminPanel() {
  const navigate = useNavigate();
  const { user, profile, handleLogout, refreshProfile } = useAuth();
  const [activeSection, setActiveSection] = useState("users");
  const [users, setUsers] = useState([]);
  const [historyItems, setHistoryItems] = useState([]);
  const [historyPagination, setHistoryPagination] = useState(EMPTY_PAGINATION);
  const [historyPageSize, setHistoryPageSize] = useState(DEFAULT_USER_PAGE_SIZE);
  const [previewHistoryId, setPreviewHistoryId] = useState(null);
  const [styles, setStyles] = useState([]);
  const [stylesPagination, setStylesPagination] = useState(EMPTY_PAGINATION);
  const [stylesPageSize, setStylesPageSize] = useState(DEFAULT_USER_PAGE_SIZE);
  const [userOptions, setUserOptions] = useState([]);
  const [userPagination, setUserPagination] = useState(EMPTY_PAGINATION);
  const [userPageSize, setUserPageSize] = useState(DEFAULT_USER_PAGE_SIZE);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [historySource, setHistorySource] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [previewSource, setPreviewSource] = useState("");
  const [previewVideo, setPreviewVideo] = useState(null);
  const [loadingSection, setLoadingSection] = useState("users");
  const [isLoadingUserOptions, setIsLoadingUserOptions] = useState(false);
  const [hasLoadedUserOptions, setHasLoadedUserOptions] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [pendingAction, setPendingAction] = useState(null);
  const requestedSectionsRef = useRef(new Set());
  const appliedUserSearchRef = useRef("");
  const modelLabel = (modelKey) =>
    profile?.imageModels?.find((model) => model.modelKey === modelKey)?.label
    || profile?.videoModels?.find((model) => model.modelKey === modelKey)?.label
    || modelKey
    || "未紀錄";

  const loadUsersSection = useCallback(
    async ({ page = 1, pageSize = DEFAULT_USER_PAGE_SIZE, search = "" } = {}) => {
      const data = normalizePaginatedData(
        await listAdminUsers({ page, pageSize, search }),
        pageSize
      );
      appliedUserSearchRef.current = search;
      setUsers(data.items);
      setUserPagination(data.pagination);
      setUserPageSize(data.pagination.pageSize);
    },
    []
  );

  const loadHistorySection = useCallback(
    async ({ userId = "", source = "", page = 1, pageSize = DEFAULT_USER_PAGE_SIZE } = {}) => {
      const data = normalizePaginatedData(
        await listAdminHistory({ userId, source, page, pageSize }),
        pageSize
      );
      setHistoryItems(data.items);
      setHistoryPagination(data.pagination);
      setHistoryPageSize(data.pagination.pageSize);
    },
    []
  );

  const loadStylesSection = useCallback(
    async ({ userId = "", page = 1, pageSize = DEFAULT_USER_PAGE_SIZE } = {}) => {
      const data = normalizePaginatedData(
        await listAdminStyles({ userId, page, pageSize }),
        pageSize
      );
      setStyles(data.items);
      setStylesPagination(data.pagination);
      setStylesPageSize(data.pagination.pageSize);
    },
    []
  );

  useEffect(() => {
    const sectionId = activeSection;
    const loaders = {
      users: () =>
        loadUsersSection({ pageSize: userPageSize, search: appliedUserSearchRef.current }),
      history: () =>
        loadHistorySection({
          userId: selectedUserId,
          source: historySource,
          pageSize: historyPageSize,
        }),
      styles: () => loadStylesSection({ userId: selectedUserId, pageSize: stylesPageSize }),
    };
    const loader = loaders[sectionId];
    if (!loader || requestedSectionsRef.current.has(sectionId)) return;

    requestedSectionsRef.current.add(sectionId);
    void Promise.resolve()
      .then(() => {
        setLoadingSection(sectionId);
        setErrorMessage("");
        return loader();
      })
      .catch((error) => {
        requestedSectionsRef.current.delete(sectionId);
        setErrorMessage(error.message || "管理資料載入失敗");
      })
      .finally(() => {
        setLoadingSection((current) => (current === sectionId ? null : current));
      });
  }, [
    activeSection,
    selectedUserId,
    historySource,
    userPageSize,
    historyPageSize,
    stylesPageSize,
    loadUsersSection,
    loadHistorySection,
    loadStylesSection,
  ]);

  const loadUserOptions = useCallback(async () => {
    setIsLoadingUserOptions(true);
    setErrorMessage("");
    try {
      const data = await listAdminUserOptions();
      setUserOptions(data || []);
    } catch (error) {
      setErrorMessage(error.message || "使用者篩選清單載入失敗");
    } finally {
      setHasLoadedUserOptions(true);
      setIsLoadingUserOptions(false);
    }
  }, []);

  useEffect(() => {
    if (
      ["history", "styles", "video-usage"].includes(activeSection) &&
      !hasLoadedUserOptions
    ) {
      void Promise.resolve().then(loadUserOptions);
    }
  }, [activeSection, hasLoadedUserOptions, loadUserOptions]);

  const runRefresh = useCallback(async (loader, failureMessage) => {
    setIsRefreshing(true);
    setErrorMessage("");
    try {
      await loader();
    } catch (error) {
      setErrorMessage(error.message || failureMessage);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const handleUserPageChange = (page) => {
    if (page < 1 || page > userPagination.totalPages || page === userPagination.page) return;
    void runRefresh(
      () =>
        loadUsersSection({
          page,
          pageSize: userPagination.pageSize || userPageSize,
          search: appliedUserSearchRef.current,
        }),
      "使用者清單載入失敗"
    );
  };

  const handleUserPageSizeChange = (value) => {
    const pageSize = Number(value);
    if (!USER_PAGE_SIZE_OPTIONS.includes(pageSize) || pageSize === userPageSize) return;
    void runRefresh(
      () => loadUsersSection({ pageSize, search: appliedUserSearchRef.current }),
      "使用者清單載入失敗"
    );
  };

  useEffect(() => {
    if (activeSection !== "users") return undefined;
    const search = userSearch.trim();
    if (search === appliedUserSearchRef.current) return undefined;
    const timer = setTimeout(() => {
      void runRefresh(
        () => loadUsersSection({ pageSize: userPageSize, search }),
        "使用者清單載入失敗"
      );
    }, USER_SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [activeSection, userSearch, userPageSize, loadUsersSection, runRefresh]);

  const handleHistoryPageChange = (page) => {
    if (
      page < 1 ||
      page > historyPagination.totalPages ||
      page === historyPagination.page
    ) {
      return;
    }
    void runRefresh(
      () =>
        loadHistorySection({
          userId: selectedUserId,
          source: historySource,
          page,
          pageSize: historyPagination.pageSize,
        }),
      "生成紀錄載入失敗"
    );
  };

  const handleHistoryPageSizeChange = (value) => {
    const pageSize = Number(value);
    if (!USER_PAGE_SIZE_OPTIONS.includes(pageSize) || pageSize === historyPageSize) return;
    void runRefresh(
      () => loadHistorySection({ userId: selectedUserId, source: historySource, pageSize }),
      "生成紀錄載入失敗"
    );
  };

  const handleHistorySourceChange = (nextSource) => {
    if (nextSource === historySource) return;
    requestedSectionsRef.current.delete("history");
    setHistorySource(nextSource);
  };

  const handleStylesPageChange = (page) => {
    if (
      page < 1 ||
      page > stylesPagination.totalPages ||
      page === stylesPagination.page
    ) {
      return;
    }
    void runRefresh(
      () =>
        loadStylesSection({
          userId: selectedUserId,
          page,
          pageSize: stylesPagination.pageSize,
        }),
      "風格資料載入失敗"
    );
  };

  const handleStylesPageSizeChange = (value) => {
    const pageSize = Number(value);
    if (!USER_PAGE_SIZE_OPTIONS.includes(pageSize) || pageSize === stylesPageSize) return;
    void runRefresh(
      () => loadStylesSection({ userId: selectedUserId, pageSize }),
      "風格資料載入失敗"
    );
  };

  const handleUserFilterChange = (nextUserId) => {
    if (nextUserId === selectedUserId) return;
    requestedSectionsRef.current.delete("history");
    requestedSectionsRef.current.delete("styles");
    setSelectedUserId(nextUserId);
  };

  const handleRoleChange = async (userId, role) => {
    setErrorMessage("");
    try {
      const updated = await updateAdminUserRole(userId, role);
      setUsers((previous) =>
        previous.map((item) => (item.id === userId ? { ...item, ...updated } : item))
      );
      setUserOptions((previous) =>
        previous.map((item) => (item.id === userId ? { ...item, ...updated } : item))
      );
    } catch (error) {
      setErrorMessage(error.message || "使用者角色更新失敗");
    }
  };

  const applyUserStatusChange = async (item) => {
    const nextIsActive = !item.isActive;
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const updated = await updateAdminUserStatus(item.id, nextIsActive);
      setUsers((previous) =>
        previous.map((userItem) => (userItem.id === item.id ? { ...userItem, ...updated } : userItem))
      );
      setUserOptions((previous) =>
        previous.map((userItem) => (userItem.id === item.id ? { ...userItem, ...updated } : userItem))
      );
      setSuccessMessage(`${item.displayName} 已${nextIsActive ? "啟用" : "停用"}。`);
    } catch (error) {
      setErrorMessage(error.message || "使用者狀態更新失敗");
    }
  };

  const handleUserStatusChange = (item) => {
    if (item.isActive) {
      setPendingAction({ kind: "deactivate-user", item });
      return;
    }
    void applyUserStatusChange(item);
  };

  const handleVideoAccessChange = async (item, field) => {
    setErrorMessage("");
    try {
      const updated = await updateAdminUserVideoAccess(item.id, { [field]: !item[field] });
      setUsers((previous) =>
        previous.map((entry) => (entry.id === item.id ? { ...entry, ...updated } : entry))
      );
      setSuccessMessage(
        field === "videoUnlimited"
          ? `${item.displayName} 的影片額度已${updated.videoUnlimited ? "改為不限額" : "恢復每日上限"}。`
          : `${item.displayName} 的影片創作已${updated.videoEnabled ? "開放" : "關閉"}。`
      );
      if (item.id === profile?.id) await refreshProfile();
    } catch (error) {
      setErrorMessage(error.message || "影片權限更新失敗");
    }
  };

  const applyDeleteStyle = async (style) => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await deleteAdminStyle(style.id);
      setStyles((previous) => previous.filter((item) => item.id !== style.id));
      setSuccessMessage(`已刪除風格「${style.name}」。`);
    } catch (error) {
      setErrorMessage(error.message || "風格刪除失敗");
    }
  };

  const selectedUser = useMemo(
    () => [...userOptions, ...users].find((item) => item.id === selectedUserId),
    [selectedUserId, userOptions, users]
  );

  const userFilterGroups = useMemo(() => {
    const source = userOptions.length > 0 ? userOptions : users;
    return PROVIDER_FILTERS.map((group) => ({
      ...group,
      users: source.filter(
        (item) => (item.authProvider || "unknown") === group.id
      ),
    })).filter((group) => group.id !== "unknown" || group.users.length > 0);
  }, [userOptions, users]);

  const viewableHistoryItems = useMemo(
    () => historyItems.filter((item) => item.hasImage),
    [historyItems]
  );
  const previewIndex = viewableHistoryItems.findIndex(
    (item) => item.id === previewHistoryId
  );
  const previewItem = previewIndex >= 0 ? viewableHistoryItems[previewIndex] : null;

  const openHistoryPreview = (historyId) => {
    setPreviewHistoryId(historyId);
    setPreviewSource(adminImageCache.get(historyId) || "");
  };

  const openVideoPreview = async (item) => {
    setErrorMessage("");
    try {
      const blob = await getAdminHistoryVideo(item.id);
      setPreviewVideo({ ...item, url: URL.createObjectURL(blob) });
    } catch (error) {
      setErrorMessage(error.message || "生成影片載入失敗");
    }
  };

  const closeVideoPreview = () => {
    if (previewVideo?.url) URL.revokeObjectURL(previewVideo.url);
    setPreviewVideo(null);
  };

  useEffect(() => {
    if (!previewHistoryId) return undefined;
    let cancelled = false;
    void loadAdminImage(previewHistoryId, getAdminHistoryImage)
      .then((imageUrl) => {
        if (!cancelled) setPreviewSource(imageUrl);
      })
      .catch((error) => {
        if (!cancelled) setErrorMessage(error.message || "生成圖片載入失敗");
      });
    return () => {
      cancelled = true;
    };
  }, [previewHistoryId]);
  const previewDetails = previewItem
    ? [
        {
          label: "使用者",
          value: [previewItem.userDisplayName, previewItem.userEmail]
            .filter(Boolean)
            .join("\n"),
        },
        { label: "功能", value: getHistorySourceLabel(previewItem.source) },
        { label: "模型", value: modelLabel(previewItem.model) },
        { label: "風格", value: previewItem.styleName },
        { label: "時間", value: formatDate(previewItem.createdAt) },
        { label: "完整 Prompt", value: previewItem.fullPrompt },
        { label: "使用者腳本", value: previewItem.userScript },
      ]
    : [];

  const activeSectionInfo = SECTIONS.find((section) => section.id === activeSection);
  const isSectionLoading = loadingSection === activeSection;
  const showsUserFilter = activeSection === "history" || activeSection === "styles";

  const handleSectionChange = (sectionId) => {
    if (sectionId === activeSection) return;
    setErrorMessage("");
    setSuccessMessage("");
    setActiveSection(sectionId);
  };

  const handleConfirmPendingAction = () => {
    const action = pendingAction;
    setPendingAction(null);
    if (action?.kind === "deactivate-user") void applyUserStatusChange(action.item);
    if (action?.kind === "delete-style") void applyDeleteStyle(action.style);
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-background pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] font-sans text-foreground">
      <AdminHeader user={user} onBack={() => navigate("/")} onLogout={handleLogout}
        commands={<CommandPalette groups={[
          { heading: "管理中心", items: SECTIONS.map(({ id, label, icon }) => ({
            label, icon, active: id === activeSection, run: () => handleSectionChange(id),
          })) },
          { heading: "前往", items: [
            { label: "返回創作平台", icon: ArrowLeft, run: () => navigate("/") },
            { label: "素材中心", icon: Library, run: () => navigate("/library") },
          ] },
        ]} />}>
        <SegmentedTabs
          tabs={SECTIONS}
          activeTab={activeSection}
          onTabChange={handleSectionChange}
          ariaLabel="管理功能"
          className="w-full max-lg:[&>button]:h-11 max-lg:[&>button]:px-0 max-lg:[&>button]:text-xs lg:w-max lg:[&>button]:px-2 [&>button[aria-pressed=true]]:font-semibold"
          renderIcon={({ icon: Icon }, active) => (
            <Icon selected={active} className="icon-sm hidden lg:block" aria-hidden="true" />
          )}
        />
      </AdminHeader>

      <main className="min-h-0 flex-1 overflow-y-auto custom-scrollbar">
        <h1 className="sr-only">{activeSectionInfo?.label}</h1>
        <div
          key={activeSection}
          className={cn(
            "mx-auto max-w-[1760px] space-y-4 px-4 pb-8 pt-2 animate-in fade-in duration-(--motion-enter) ease-emphasized motion-reduce:animate-none lg:px-6 lg:pt-4",
            activeSection === "models" && "lg:flex lg:h-full lg:flex-col lg:pb-6"
          )}
        >
          <div className="flex min-w-0 items-center gap-2 empty:hidden">
            {(isRefreshing || loadingSection) && (
              <Loading className="icon-sm animate-spin text-muted-foreground motion-reduce:animate-none" aria-label="載入中" />
            )}
            {showsUserFilter && selectedUser && (
              <div className="flex min-w-0 items-center gap-1 rounded-lg bg-muted py-1 pl-3 pr-1 text-xs">
                <span className="min-w-0 truncate">
                  篩選：<span className="font-medium">{selectedUser.displayName}</span>
                  <span className="text-muted-foreground">（{selectedUser.email}）</span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => handleUserFilterChange("")}
                  className="size-6 shrink-0 rounded-full"
                  aria-label="清除使用者篩選"
                >
                  <Close className="icon-xs" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>

          {errorMessage && (
            <div
              className="flex items-center gap-2 rounded-lg border border-destructive/50 bg-destructive/5 px-4 py-2.5 text-sm text-destructive animate-in fade-in slide-in-from-top-2 duration-(--motion-enter) ease-emphasized motion-reduce:animate-none"
              role="alert"
            >
              <AlertCircle className="icon-sm shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}
          {successMessage && (
            <div
              className="flex items-center gap-2 rounded-lg border border-success/40 bg-success/5 px-4 py-2.5 text-sm text-foreground animate-in fade-in slide-in-from-top-2 duration-(--motion-enter) ease-emphasized motion-reduce:animate-none"
              role="status"
            >
              <Check className="icon-sm shrink-0 text-success" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          {(activeSection === "users" || showsUserFilter) && (
            <div className="flex flex-wrap items-center gap-2">
              {activeSection === "users" && (
                <div className="relative min-w-0 grow basis-48 lg:max-w-80">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 icon-sm -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={userSearch}
                    onChange={(event) => setUserSearch(event.target.value)}
                    placeholder="搜尋姓名或 Email"
                    aria-label="搜尋使用者"
                    autoComplete="off"
                    className="h-11 pl-9 text-base lg:h-9 lg:text-sm"
                  />
                </div>
              )}
              {activeSection === "history" && (
                <SelectField
                  value={historySource}
                  onValueChange={handleHistorySourceChange}
                  disabled={isRefreshing}
                  className={cn(COMPACT_SELECT_CLASS, "min-w-36 max-lg:grow")}
                  aria-label="依功能篩選生成紀錄"
                  emptyLabel="全部功能"
                  options={HISTORY_SOURCE_LABELS.map((item) => ({ value: item.id, label: item.label }))}
                />
              )}
              {showsUserFilter &&
                userFilterGroups.map((group) => (
                  <UserFilterSelect
                    key={group.id}
                    label={group.label}
                    users={group.users}
                    value={
                      group.users.some((item) => item.id === selectedUserId)
                        ? selectedUserId
                        : ""
                    }
                    onChange={handleUserFilterChange}
                    disabled={isLoadingUserOptions}
                    allLabel="全部使用者"
                  />
                ))}
              <div className="ml-auto">
                {activeSection === "users" && (
                  <PageSizeSelect
                    value={userPageSize}
                    onChange={handleUserPageSizeChange}
                    disabled={isRefreshing}
                    ariaLabel="每頁顯示使用者數量"
                  />
                )}
                {activeSection === "history" && (
                  <PageSizeSelect
                    value={historyPageSize}
                    onChange={handleHistoryPageSizeChange}
                    disabled={isRefreshing}
                    ariaLabel="每頁顯示生成紀錄數量"
                  />
                )}
                {activeSection === "styles" && (
                  <PageSizeSelect
                    value={stylesPageSize}
                    onChange={handleStylesPageSizeChange}
                    disabled={isRefreshing}
                    ariaLabel="每頁顯示風格數量"
                  />
                )}
              </div>
            </div>
          )}

          {isSectionLoading ? (
            <div className="flex min-h-56 items-center justify-center rounded-xl border border-border bg-card">
              <Loading className="icon-lg animate-spin text-primary motion-reduce:animate-none" aria-label="載入管理資料" />
            </div>
          ) : (
            <>
              {activeSection === "users" && (
                <AdminTable
                  columns={["使用者", "登入方式", "角色", "狀態", "影片創作", { label: "生成紀錄", align: "right" }, { label: "儲存風格", align: "right" }, "加入時間", { label: "操作", align: "right" }]}
                  isEmpty={users.length === 0}
                  emptyMessage={userSearch.trim() ? "找不到符合搜尋條件的使用者。" : "目前沒有使用者資料。"}
                  footer={
                    <AdminTablePagination
                      pagination={userPagination}
                      itemLabel="位使用者"
                      isRefreshing={isRefreshing}
                      onPageChange={handleUserPageChange}
                    />
                  }
                >
                  {users.map((item) => {
                    const isSelf = item.id === profile?.id && item.isActive;
                    return (
                      <tr
                        key={item.id}
                        className={cn("max-lg:grid-cols-[minmax(0,1fr)_auto] transition-colors hover:bg-muted/30", !item.isActive && "bg-muted/20 text-muted-foreground")}
                      >
                        <td>
                          <p className="font-medium text-foreground">{item.displayName}</p>
                          <p className="text-xs text-muted-foreground">{item.email}</p>
                        </td>
                        <td data-label="登入方式" className="whitespace-nowrap lg:text-xs lg:text-muted-foreground">
                          {providerLabel(item.authProvider)}
                        </td>
                        <td className="max-lg:justify-self-end">
                          <SelectField
                            value={item.role}
                            onValueChange={(role) => handleRoleChange(item.id, role)}
                            className={COMPACT_SELECT_CLASS}
                            aria-label={`${item.displayName} 的角色`}
                            options={ROLE_OPTIONS}
                          />
                        </td>
                        <td className="max-lg:col-start-2 max-lg:row-start-1 max-lg:justify-self-end">
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs">
                            <span
                              aria-hidden="true"
                              className={cn("size-1.5 rounded-full", item.isActive ? "bg-success" : "bg-destructive")}
                            />
                            {item.isActive ? "啟用" : "已停用"}
                          </span>
                        </td>
                        <td data-label="影片創作" className="col-span-full">
                          <div className="flex flex-wrap gap-x-6 lg:flex-col lg:gap-2">
                            <VideoAccessSwitch
                              checked={Boolean(item.videoEnabled)}
                              label="開放"
                              ariaLabel={`${item.displayName} 影片創作`}
                              disabled={!item.isActive}
                              onToggle={() => void handleVideoAccessChange(item, "videoEnabled")}
                            />
                            <VideoAccessSwitch
                              checked={Boolean(item.videoUnlimited)}
                              label="不限額"
                              ariaLabel={`${item.displayName} 影片不限額`}
                              disabled={!item.isActive || !item.videoEnabled}
                              onToggle={() => void handleVideoAccessChange(item, "videoUnlimited")}
                            />
                          </div>
                        </td>
                        <td data-label="生成紀錄" className="tabular-nums lg:text-right">{item.generationCount}</td>
                        <td data-label="儲存風格" className="text-right tabular-nums">{item.styleCount}</td>
                        <td data-label="加入時間" className="text-xs tabular-nums text-muted-foreground">{formatDate(item.createdAt)}</td>
                        <td className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleUserStatusChange(item)}
                            disabled={isSelf}
                            title={isSelf ? "不能停用目前登入的管理員帳號" : undefined}
                            aria-label={`${item.isActive ? "停用" : "啟用"} ${item.displayName}`}
                            className={cn(
                              "gap-2 max-lg:h-11",
                              item.isActive
                                ? "text-destructive hover:bg-destructive/5 hover:text-destructive"
                                : "text-success hover:bg-success/5 hover:text-success"
                            )}
                          >
                            {item.isActive ? (
                              <UserX className="icon-sm" aria-hidden="true" />
                            ) : (
                              <UserCheck className="icon-sm" aria-hidden="true" />
                            )}
                            {item.isActive ? "停用" : "啟用"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </AdminTable>
              )}

              {activeSection === "history" && (
                <AdminTable
                  columns={["內容", "使用者", "功能", "模型", "提示詞", "時間"]}
                  isEmpty={historyItems.length === 0}
                  emptyMessage="目前沒有生成紀錄。"
                  footer={
                    <AdminTablePagination
                      pagination={historyPagination}
                      itemLabel="筆紀錄"
                      isRefreshing={isRefreshing}
                      onPageChange={handleHistoryPageChange}
                    />
                  }
                >
                  {historyItems.map((item) => (
                    <tr key={item.id} className="align-top transition-colors hover:bg-muted/30">
                      <td>
                        {item.hasImage ? (
                          <button
                            type="button"
                            onClick={() => openHistoryPreview(item.id)}
                            aria-label={`放大查看 ${item.userDisplayName} 的生成圖片`}
                            className="group relative block h-14 w-20 overflow-hidden rounded-lg border border-border press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                          >
                            <AdminRemoteImage
                              id={item.id}
                              fetcher={getAdminHistoryImage}
                              alt=""
                              width={80}
                              height={54}
                              className="h-full w-full object-cover"
                              placeholderClassName="h-full w-full"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity duration-(--motion-hover) ease-emphasized group-hover:opacity-100 group-focus-visible:opacity-100">
                              <ZoomIn className="icon-sm text-white" aria-hidden="true" />
                            </span>
                          </button>
                        ) : item.hasVideo ? (
                          <button
                            type="button"
                            onClick={() => void openVideoPreview(item)}
                            aria-label={`播放 ${item.userDisplayName} 的生成影片`}
                            className="flex h-14 w-20 items-center justify-center rounded-lg border border-border bg-muted text-primary press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Film aria-hidden="true" />
                          </button>
                        ) : (
                          <span className="flex h-14 w-20 items-center justify-center rounded-lg bg-muted text-xs text-muted-foreground">無預覽</span>
                        )}
                      </td>
                      <td>
                        <p className="font-medium">{item.userDisplayName}</p>
                        <p className="text-xs text-muted-foreground">{item.userEmail}</p>
                      </td>
                      <td data-label="功能">
                        <Badge variant="secondary">{getHistorySourceLabel(item.source)}</Badge>
                      </td>
                      <td data-label="模型">
                        <Badge variant="outline">{modelLabel(item.model)}</Badge>
                      </td>
                      <td data-label="提示詞" className="col-span-full lg:max-w-[360px]">
                        <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground" title={item.fullPrompt || item.userScript || ""}>
                          {item.fullPrompt || item.userScript || "—"}
                        </p>
                      </td>
                      <td className="col-span-full text-xs tabular-nums text-muted-foreground">{formatDate(item.createdAt)}</td>
                    </tr>
                  ))}
                </AdminTable>
              )}

              {activeSection === "models" && <AiModelSettings />}
              {activeSection === "video-usage" && (
                <VideoUsageReport users={userOptions} models={profile?.videoModels || []} loadingUsers={isLoadingUserOptions} />
              )}

              {activeSection === "styles" && (
                <AdminTable
                  columns={["風格", "擁有者", "分類 / 狀態", { label: "使用次數", align: "right" }, { label: "操作", align: "right" }]}
                  isEmpty={styles.length === 0}
                  emptyMessage="目前沒有風格資料。"
                  footer={
                    <AdminTablePagination
                      pagination={stylesPagination}
                      itemLabel="筆風格"
                      isRefreshing={isRefreshing}
                      onPageChange={handleStylesPageChange}
                    />
                  }
                >
                  {styles.map((style) => (
                    <tr key={style.id} className="align-top transition-colors hover:bg-muted/30">
                      <td className="col-span-full">
                        <div className="flex items-start gap-3">
                          {style.hasPreview ? (
                            <AdminRemoteImage
                              id={style.id}
                              fetcher={getAdminStylePreview}
                              alt=""
                              width={48}
                              height={48}
                              className="h-12 w-12 rounded-lg border border-border object-cover"
                              placeholderClassName="h-12 w-12 rounded-lg border border-border"
                            />
                          ) : (
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-muted"><Palette className="icon-sm text-muted-foreground" aria-hidden="true" /></span>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium">{style.name}</p>
                            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{style.description || style.prompt}</p>
                            {style.tags?.length > 0 && <p className="mt-1 truncate text-[11px] text-muted-foreground">#{style.tags.join(" #")}</p>}
                          </div>
                        </div>
                      </td>
                      <td data-label="擁有者">
                        <p className="font-medium">{style.authorName}</p>
                        <p className="text-xs text-muted-foreground">{style.authorEmail}</p>
                      </td>
                      <td data-label="分類 / 狀態">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant="secondary">{style.category}</Badge>
                          <Badge variant="outline">{style.visibility === "shared" ? "共享" : "私人"}</Badge>
                        </div>
                      </td>
                      <td data-label="使用次數" className="tabular-nums lg:text-right">
                        {style.usageCount}
                        <span className="ml-1 text-xs text-muted-foreground">次</span>
                      </td>
                      <td className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setPendingAction({ kind: "delete-style", style })}
                          aria-label={`刪除 ${style.name}`}
                          className="gap-1.5 text-destructive hover:bg-destructive/5 hover:text-destructive"
                        >
                          <Trash className="icon-sm" aria-hidden="true" />
                          刪除
                        </Button>
                      </td>
                    </tr>
                  ))}
                </AdminTable>
              )}
            </>
          )}
        </div>
      </main>

      {previewVideo && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95 p-3" role="dialog" aria-modal="true" aria-label="管理員影片預覽">
          <div className="flex justify-end">
            <Button type="button" variant="ghost" size="icon" className="text-white hover:bg-white/10" onClick={closeVideoPreview} aria-label="關閉影片">
              <Close aria-hidden="true" />
            </Button>
          </div>
          <video src={previewVideo.url} controls autoPlay playsInline className="mx-auto my-auto max-h-[calc(100dvh-5rem)] w-full max-w-5xl object-contain" />
        </div>
      )}

      <AlertDialog open={Boolean(pendingAction)} onOpenChange={(open) => { if (!open) setPendingAction(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.kind === "delete-style" ? "刪除風格" : "停用使用者"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.kind === "delete-style"
                ? `確定要刪除「${pendingAction.style.name}」嗎？相關歷史紀錄仍會保留。`
                : `確定要停用 ${pendingAction?.item.displayName} 嗎？停用後該使用者將無法使用系統，之後可再重新啟用。`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmPendingAction}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {pendingAction?.kind === "delete-style" ? "確認刪除" : "確認停用"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AnimatePresence>
        {previewItem && (
          <ImageLightbox
            src={previewSource}
            alt={`${previewItem.userDisplayName} 的生成圖片`}
            details={previewDetails}
            downloadUrl={previewSource}
            downloadName={`pixora-${previewItem.id}.png`}
            position={{ index: previewIndex, total: viewableHistoryItems.length }}
            onPrev={
              previewIndex > 0
                ? () => openHistoryPreview(viewableHistoryItems[previewIndex - 1].id)
                : undefined
            }
            onNext={
              previewIndex < viewableHistoryItems.length - 1
                ? () => openHistoryPreview(viewableHistoryItems[previewIndex + 1].id)
                : undefined
            }
            onClose={() => setPreviewHistoryId(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
