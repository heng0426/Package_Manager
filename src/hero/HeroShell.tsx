import { useEffect, useMemo, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  ArrowDownToLine,
  Copy,
  CopyCheck,
  Folder,
  FolderOpen,
  Layers,
  ListChecks,
  Minus,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Square,
  Sun,
  UploadCloud,
  X,
} from "lucide-react";
import {
  Button,
  Card,
  Chip,
  Meter,
  ProgressBar,
  Separator,
  Skeleton,
  Surface,
  Tabs,
  Toast,
  Tooltip,
} from "@heroui/react";
import appIconUrl from "../../src-tauri/icons/128x128.png";
import { formatSize } from "@/lib/format";
import type { AppShellProps } from "@/shell-types";
import type {
  AppConfig,
  DeployProfile,
  InstalledFilter,
  NavTarget,
  PackageItem,
  ViewMode,
} from "@/types";
import { HeroAppUpdateDialog } from "./HeroAppUpdateDialog";
import {
  HeroContextMenu,
  type HeroPackageActions,
} from "./HeroContextMenu";
import { HeroDuplicatesView } from "./HeroDuplicatesView";
import { HeroLibraryView } from "./HeroLibraryView";
import {
  HeroAddToProfileModal,
  HeroConfirmAlertDialog,
  HeroCreateCategoryModal,
  HeroMoveCategoryModal,
  HeroProfileEditorModal,
  HeroRenameModal,
} from "./HeroModals";
import { HERO_PROFILE_ICONS } from "./HeroPrimitives";
import { HeroProfileView } from "./HeroProfileView";
import { HeroQueueView } from "./HeroQueueView";
import { HeroSettingsView } from "./HeroSettingsView";

const EMPTY_CONFIG: AppConfig = {
  portableExtractRoot: "",
  defaultArchiveAction: "open",
  theme: "system",
  uiStyle: "heroui",
  profiles: [],
  packageOverrides: {},
};

type HeroPage =
  | { type: "library"; categoryId: string | null }
  | { type: "profile"; id: string }
  | { type: "queue" }
  | { type: "duplicates" }
  | { type: "settings" };

function initialHeroPage(nav: NavTarget, settingsOpen: boolean): HeroPage {
  if (settingsOpen) return { type: "settings" };
  if (nav.type === "duplicates") return { type: "duplicates" };
  if (nav.type === "profile") return { type: "profile", id: nav.id };
  if (nav.type === "category") {
    return { type: "library", categoryId: nav.id };
  }
  return { type: "library", categoryId: null };
}

export function HeroShell(props: AppShellProps) {
  const {
    snapshot,
    loading,
    error,
    packageMap,
    installedCount,
    totalSizeBytes,
    appVersion,
    uiStyle,
    resolvedTheme,
    onChangeUiStyle,
    onChangeTheme,
    onToggleTheme,
    nav,
    onSelectNav,
    search,
    onSearchChange,
    installedFilter,
    onInstalledFilterChange,
    sortKey,
    onSortKeyChange,
    isDragOver,
    dropCategoryLabel,
    settingsOpen,
    onSettingsOpenChange,
    appPrefs,
    updateStatus,
    updateDialogOpen,
    onUpdateDialogOpenChange,
    hasUpdateBadge,
    queue,
    onStartQueue,
    onPauseQueue,
    onResumeQueue,
    onSkipQueueItem,
    onCancelQueue,
    onClearQueue,
    onRescan,
    onSelectRepoPath,
    onPickInitialRepo,
    onRevealRepo,
    onUpdateConfig,
    onUpdatePackageOverride,
    onQuickAction,
    onLaunchPackage,
    onExtractPackage,
    onRenamePackage,
    onMovePackage,
    onCreateCategory,
    onRevealPackage,
    onTrashPackages,
    onSaveProfile,
    onDeleteProfile,
    onAddToExistingProfile,
    onCreateAndAddProfile,
    onReorderProfile,
    onRemoveFromProfile,
    onSaveProxy,
    onSaveAutoCheck,
    onCheckUpdate,
    onStartUpdateDownload,
    onCancelUpdateDownload,
    onApplyUpdate,
    onSkipUpdateVersion,
    onExportManualUpdate,
    onRelaunchAdmin,
    onNotify,
  } = props;

  const [maximized, setMaximized] = useState(false);
  const [page, setPage] = useState<HeroPage>(() =>
    initialHeroPage(nav, settingsOpen),
  );
  // HeroUI Precision Console defaults to high-density list table view
  const [heroViewMode, setHeroViewMode] = useState<ViewMode>("list");
  const [inspectorOpen, setInspectorOpen] = useState(
    () => window.innerWidth >= 1060,
  );
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const lastSelectedRef = useRef<string | null>(null);
  const [skipInstalledInProfile, setSkipInstalledInProfile] = useState(true);

  // Overlays & dialogs
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    pkg: PackageItem;
  } | null>(null);
  const [renamePkg, setRenamePkg] = useState<PackageItem | null>(null);
  const [movePkg, setMovePkg] = useState<PackageItem | null>(null);
  const [addToProfileIds, setAddToProfileIds] = useState<string[] | null>(null);
  const [editingProfile, setEditingProfile] = useState<
    DeployProfile | "new" | null
  >(null);
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [confirmTrashIds, setConfirmTrashIds] = useState<string[] | null>(null);
  const lastTrashIdsRef = useRef<string[]>([]);
  if (confirmTrashIds) lastTrashIdsRef.current = confirmTrashIds;

  const [confirmDeleteProfile, setConfirmDeleteProfile] =
    useState<DeployProfile | null>(null);
  const lastDeleteProfileRef = useRef<string>("");
  if (confirmDeleteProfile) {
    lastDeleteProfileRef.current = confirmDeleteProfile.name;
  }

  // Track window maximize state
  useEffect(() => {
    const win = getCurrentWindow();
    void win.isMaximized().then(setMaximized).catch(() => {});
    let unlisten: (() => void) | undefined;
    void win
      .onResized(() => {
        void win.isMaximized().then(setMaximized).catch(() => {});
      })
      .then((fn) => {
        unlisten = fn;
      });
    return () => {
      unlisten?.();
    };
  }, []);

  // If switched from Glass mode while viewing "uninstalled", map to Library + uninstalled tab
  useEffect(() => {
    if (nav.type === "uninstalled") {
      onInstalledFilterChange("uninstalled");
      onSelectNav({ type: "all" });
    }
  }, [nav.type, onInstalledFilterChange, onSelectNav]);

  const navigate = (next: HeroPage) => {
    setPage(next);
    setSelectedIds(new Set());
    lastSelectedRef.current = null;
    setContextMenu(null);
    onSettingsOpenChange(next.type === "settings");
    if (next.type === "library") {
      onSelectNav(
        next.categoryId
          ? { type: "category", id: next.categoryId }
          : { type: "all" },
      );
    } else if (next.type === "profile") {
      onSelectNav({ type: "profile", id: next.id });
    } else if (next.type === "duplicates") {
      onSelectNav({ type: "duplicates" });
    }
  };

  const activeProfile = useMemo(() => {
    if (page.type !== "profile" || !snapshot) return null;
    return snapshot.config.profiles.find((p) => p.id === page.id) ?? null;
  }, [page, snapshot]);

  // Packages scoped to current library view (before installedFilter) for accurate tab counts
  const libraryBasePackages = useMemo(() => {
    if (!snapshot) return [];
    if (page.type === "library" && page.categoryId) {
      return snapshot.packages.filter((p) => p.categoryId === page.categoryId);
    }
    return snapshot.packages;
  }, [snapshot, page]);

  const libraryTabCounts = useMemo(() => {
    const total = libraryBasePackages.length;
    const inst = libraryBasePackages.filter((p) => p.installed).length;
    return {
      all: total,
      uninstalled: total - inst,
      installed: inst,
    };
  }, [libraryBasePackages]);

  const visibleLibraryPackages = useMemo(() => {
    let list = libraryBasePackages;
    if (installedFilter === "uninstalled") {
      list = list.filter((p) => !p.installed);
    } else if (installedFilter === "installed") {
      list = list.filter((p) => p.installed);
    }

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.displayName.toLowerCase().includes(q) ||
          p.fileName.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          (p.version?.toLowerCase().includes(q) ?? false),
      );
    }

    const sorted = [...list];
    if (sortKey === "size") {
      sorted.sort((a, b) => b.sizeBytes - a.sizeBytes);
    } else if (sortKey === "modified") {
      sorted.sort((a, b) => b.modifiedAt - a.modifiedAt);
    } else {
      sorted.sort((a, b) =>
        a.displayName.localeCompare(b.displayName, "zh-CN", {
          sensitivity: "base",
        }),
      );
    }
    return sorted;
  }, [libraryBasePackages, installedFilter, search, sortKey]);

  const profilePackages = useMemo(() => {
    if (!activeProfile) return [];
    return activeProfile.items
      .map((id) => packageMap.get(id))
      .filter((p): p is PackageItem => Boolean(p));
  }, [activeProfile, packageMap]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "Escape") {
        setSelectedIds(new Set());
        setContextMenu(null);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        if (page.type === "library" && visibleLibraryPackages.length > 0) {
          e.preventDefault();
          setSelectedIds(new Set(visibleLibraryPackages.map((p) => p.id)));
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [page.type, visibleLibraryPackages]);

  const handleToggleSelect = (id: string, shiftKey: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (shiftKey && lastSelectedRef.current) {
        const ids = visibleLibraryPackages.map((p) => p.id);
        const start = ids.indexOf(lastSelectedRef.current);
        const end = ids.indexOf(id);
        if (start !== -1 && end !== -1) {
          const [lo, hi] = start < end ? [start, end] : [end, start];
          for (let i = lo; i <= hi; i++) next.add(ids[i]);
          return next;
        }
      }
      if (next.has(id)) next.delete(id);
      else next.add(id);
      lastSelectedRef.current = id;
      return next;
    });
  };

  const handleStartQueueAndNavigate = async (
    ids: string[],
    mode: "sequential" | "parallel",
  ) => {
    const started = await onStartQueue(ids, mode, true);
    if (started) {
      navigate({ type: "queue" });
    }
  };

  const handleDeployProfile = (mode: "sequential" | "parallel") => {
    if (!activeProfile) return;
    const targetIds = profilePackages
      .filter((p) => (skipInstalledInProfile ? !p.installed : true))
      .map((p) => p.id);
    if (targetIds.length === 0) {
      onNotify("方案内所有软件均已安装", "info");
      return;
    }
    void handleStartQueueAndNavigate(targetIds, mode);
  };

  const executeTrash = async () => {
    const ids = confirmTrashIds;
    if (!ids?.length) return;
    setConfirmTrashIds(null);
    const ok = await onTrashPackages(ids);
    if (ok) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of ids) next.delete(id);
        return next;
      });
      if (focusedId && ids.includes(focusedId)) {
        setFocusedId(null);
      }
    }
  };

  const executeDeleteProfile = async () => {
    if (!confirmDeleteProfile) return;
    const target = confirmDeleteProfile;
    setConfirmDeleteProfile(null);
    await onDeleteProfile(target);
    navigate({ type: "library", categoryId: null });
  };

  const packageActions: HeroPackageActions = {
    onLaunch: (pkg, admin) => void onLaunchPackage(pkg, admin),
    onExtract: (pkg) => void onExtractPackage(pkg),
    onInspect: (pkg) => {
      setFocusedId(pkg.id);
      setInspectorOpen(true);
    },
    onAddToProfile: (pkg) => setAddToProfileIds([pkg.id]),
    onMove: (pkg) => setMovePkg(pkg),
    onRename: (pkg) => setRenamePkg(pkg),
    onReveal: onRevealPackage,
    onTrash: (pkg) => setConfirmTrashIds([pkg.id]),
  };

  const pageTitle = useMemo(() => {
    if (page.type === "queue") return "安装队列";
    if (page.type === "duplicates") return "重复清理";
    if (page.type === "settings") return "应用设置";
    if (page.type === "profile") return activeProfile?.name ?? "装机方案";
    if (page.categoryId) {
      return (
        snapshot?.categories.find((c) => c.id === page.categoryId)?.name ??
        page.categoryId
      );
    }
    return "软件库";
  }, [page, activeProfile, snapshot]);

  const totalPackages = snapshot?.packages.length ?? 0;
  const coveragePct =
    totalPackages > 0 ? Math.round((installedCount / totalPackages) * 100) : 0;
  const shortRepoName = snapshot?.repoPath
    ? snapshot.repoPath.replace(/\\+$/, "").split("\\").pop() || snapshot.repoPath
    : "未选择仓库";

  const queueTotal = queue.items.length;
  const queueDone = queue.items.filter(
    (i) =>
      i.status === "completed" ||
      i.status === "skipped" ||
      i.status === "failed",
  ).length;
  const queuePct =
    queueTotal > 0 ? Math.round((queueDone / queueTotal) * 100) : 0;

  const trashTargetIds = confirmTrashIds ?? lastTrashIdsRef.current;
  const singleTrashPkg =
    trashTargetIds.length === 1 ? packageMap.get(trashTargetIds[0]) : undefined;

  const navBtnCls = (active: boolean) =>
    `group flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 text-[13px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-focus ${
      active
        ? "bg-accent-soft font-medium text-accent"
        : "text-foreground/80 hover:bg-default/75 hover:text-foreground"
    }`;

  return (
    <div className="flex h-full w-full overflow-hidden bg-background text-foreground">
      {/* Left Navigation Sidebar (216px) */}
      <aside className="flex w-[216px] shrink-0 flex-col border-r border-separator bg-surface select-none">
        {/* Draggable Brand Header */}
        <div
          data-tauri-drag-region
          className="flex h-12 shrink-0 items-center justify-between gap-2 px-4"
        >
          <div
            data-tauri-drag-region
            className="flex min-w-0 items-center gap-2.5"
          >
            <img
              src={appIconUrl}
              alt="软件仓库"
              draggable={false}
              className="pointer-events-none size-6 shrink-0 object-contain"
            />
            <span
              data-tauri-drag-region
              className="truncate text-[14px] font-semibold tracking-[-0.015em] text-foreground"
            >
              软件仓库
            </span>
          </div>
          <span
            data-tauri-drag-region
            className="shrink-0 font-mono text-[10.5px] text-muted tabular-nums"
          >
            V{appVersion}
          </span>
        </div>

        {/* Scrollable Navigation Rail */}
        <nav
          aria-label="主控制台导航"
          className="scroll-stable flex-1 space-y-4 overflow-y-auto px-2.5 py-2"
        >
          {/* Core Console Views */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => navigate({ type: "library", categoryId: null })}
              className={navBtnCls(
                page.type === "library" && page.categoryId === null,
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Layers
                  className={`size-4 shrink-0 ${
                    page.type === "library" && page.categoryId === null
                      ? "text-accent"
                      : "text-muted group-hover:text-foreground"
                  }`}
                />
                <span className="truncate">软件库</span>
              </span>
              <Chip
                size="sm"
                variant="soft"
                color="default"
                className="h-5 px-1.5 font-mono text-[10.5px] tabular-nums"
              >
                {totalPackages}
              </Chip>
            </button>

            <button
              type="button"
              onClick={() => navigate({ type: "queue" })}
              className={navBtnCls(page.type === "queue")}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <ListChecks
                  className={`size-4 shrink-0 ${
                    page.type === "queue"
                      ? "text-accent"
                      : "text-muted group-hover:text-foreground"
                  }`}
                />
                <span className="truncate">安装队列</span>
              </span>
              {queueTotal > 0 && (
                <Chip
                  size="sm"
                  variant="soft"
                  color={queue.isRunning ? "accent" : "success"}
                  className="h-5 px-1.5 font-mono text-[10.5px] tabular-nums"
                >
                  {queueDone}/{queueTotal}
                </Chip>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate({ type: "duplicates" })}
              className={navBtnCls(page.type === "duplicates")}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <CopyCheck
                  className={`size-4 shrink-0 ${
                    page.type === "duplicates"
                      ? "text-accent"
                      : "text-muted group-hover:text-foreground"
                  }`}
                />
                <span className="truncate">重复清理</span>
              </span>
              {(snapshot?.duplicates.length ?? 0) > 0 && (
                <Chip
                  size="sm"
                  variant="soft"
                  color="warning"
                  className="h-5 px-1.5 font-mono text-[10.5px] tabular-nums"
                >
                  {snapshot?.duplicates.length}
                </Chip>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate({ type: "settings" })}
              className={navBtnCls(page.type === "settings")}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Settings
                  className={`size-4 shrink-0 ${
                    page.type === "settings"
                      ? "text-accent"
                      : "text-muted group-hover:text-foreground"
                  }`}
                />
                <span className="truncate">应用设置</span>
              </span>
              {hasUpdateBadge && (
                <span
                  aria-label="有可用更新"
                  className="size-2 shrink-0 rounded-full bg-danger"
                />
              )}
            </button>
          </div>

          <Separator />

          {/* Deploy Profiles */}
          <div className="space-y-1">
            <div className="flex h-6 items-center justify-between px-2.5">
              <span className="text-[11px] font-medium text-muted">
                装机方案
              </span>
              <Tooltip>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="新建装机方案"
                  onPress={() => setEditingProfile("new")}
                  className="size-6 min-w-6 rounded-lg text-muted hover:text-foreground [&_svg]:size-3.5"
                >
                  <Plus />
                </Button>
                <Tooltip.Content>新建装机方案</Tooltip.Content>
              </Tooltip>
            </div>

            {(snapshot?.config.profiles.length ?? 0) === 0 ? (
              <button
                type="button"
                onClick={() => setEditingProfile("new")}
                className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 text-[12px] text-muted transition-colors hover:bg-default/65 hover:text-foreground"
              >
                <Plus className="size-3.5 shrink-0" />
                <span>创建第一个方案</span>
              </button>
            ) : (
              snapshot?.config.profiles.map((p) => {
                const IconComp = HERO_PROFILE_ICONS[p.icon] ?? Sparkles;
                const active = page.type === "profile" && page.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => navigate({ type: "profile", id: p.id })}
                    className={navBtnCls(active)}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <IconComp
                        className={`size-3.5 shrink-0 ${
                          active
                            ? "text-accent"
                            : "text-muted group-hover:text-foreground"
                        }`}
                      />
                      <span className="truncate">{p.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-muted tabular-nums">
                      {p.items.length}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <Separator />

          {/* Repository Folder Categories */}
          <div className="space-y-1">
            <div className="flex h-6 items-center justify-between px-2.5">
              <span className="text-[11px] font-medium text-muted">
                分类目录
              </span>
              <Tooltip>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="新建分类目录"
                  onPress={() => setCreatingCategory(true)}
                  className="size-6 min-w-6 rounded-lg text-muted hover:text-foreground [&_svg]:size-3.5"
                >
                  <Plus />
                </Button>
                <Tooltip.Content>新建分类文件夹</Tooltip.Content>
              </Tooltip>
            </div>

            {(snapshot?.categories ?? []).map((cat) => {
              const active =
                page.type === "library" && page.categoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    navigate({ type: "library", categoryId: cat.id })
                  }
                  className={`group flex h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 text-[12.5px] transition-colors ${
                    active
                      ? "bg-accent-soft font-medium text-accent"
                      : "text-foreground/80 hover:bg-default/75 hover:text-foreground"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Folder
                      className={`size-3.5 shrink-0 ${
                        active
                          ? "text-accent"
                          : "text-muted group-hover:text-foreground"
                      }`}
                    />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-muted tabular-nums">
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Sidebar Footer: Update Banner + Queue Mini Status + Repository Telemetry Dock */}
        <div className="shrink-0 space-y-2 border-t border-separator p-2.5">
          {hasUpdateBadge && updateStatus?.latestWindows && (
            <button
              type="button"
              onClick={() => onUpdateDialogOpenChange(true)}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-accent-soft px-3 py-2 text-left text-[12px] font-medium text-accent transition-colors hover:bg-accent-soft-hover"
            >
              <span className="flex min-w-0 items-center gap-1.5 truncate">
                <ArrowDownToLine className="size-3.5 shrink-0" />
                <span className="truncate">
                  {updateStatus.phase === "ready_to_install"
                    ? "重启安装新版本"
                    : `新版 V${updateStatus.latestWindows.version}`}
                </span>
              </span>
            </button>
          )}

          {queue.isRunning && queueTotal > 0 && page.type !== "queue" && (
            <button
              type="button"
              onClick={() => navigate({ type: "queue" })}
              className="w-full cursor-pointer space-y-1.5 rounded-xl border border-accent/35 bg-accent-soft/45 px-3 py-2 text-left transition-colors hover:bg-accent-soft/75"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-accent">
                  {queue.isPaused ? "队列已暂停" : "队列执行中"}
                </span>
                <span className="font-mono text-accent tabular-nums">
                  {queueDone}/{queueTotal}
                </span>
              </div>
              <ProgressBar
                aria-label="安装队列迷你进度"
                value={queuePct}
                color="accent"
                size="sm"
                className="w-full"
              >
                <ProgressBar.Track className="h-1 bg-border/80">
                  <ProgressBar.Fill />
                </ProgressBar.Track>
              </ProgressBar>
            </button>
          )}

          {/* Live Repository Telemetry Dock */}
          <Surface
            variant="secondary"
            className="space-y-2 rounded-xl px-3 py-2.5"
          >
            <div className="flex items-center justify-between gap-1.5 text-[11.5px]">
              <Tooltip>
                <Tooltip.Trigger className="flex min-w-0 flex-1">
                  <button
                    type="button"
                    disabled={!snapshot}
                    onClick={onRevealRepo}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left font-medium text-foreground transition-colors hover:text-accent disabled:cursor-default"
                  >
                    <span
                      className={`size-2 shrink-0 rounded-full ${
                        snapshot ? "bg-success" : "bg-muted/45"
                      }`}
                    />
                    <span className="truncate">{shortRepoName}</span>
                  </button>
                </Tooltip.Trigger>
                <Tooltip.Content>
                  {snapshot?.repoPath
                    ? `点击打开：${snapshot.repoPath}`
                    : "尚未加载软件仓库"}
                </Tooltip.Content>
              </Tooltip>

              <Tooltip>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="重新扫描仓库"
                  onPress={() => void onRescan(false)}
                  className="size-6 min-w-6 shrink-0 rounded-md text-muted hover:text-foreground [&_svg]:size-3"
                >
                  <RefreshCw />
                </Button>
                <Tooltip.Content>重新扫描仓库与已装状态</Tooltip.Content>
              </Tooltip>
            </div>

            {snapshot && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10.5px] text-muted">
                  <span className="font-mono tabular-nums">
                    已装 {installedCount}/{totalPackages}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatSize(totalSizeBytes)}
                  </span>
                </div>
                <Meter
                  aria-label="仓库已装覆盖率"
                  size="sm"
                  color="accent"
                  value={coveragePct}
                  className="block w-full"
                >
                  <Meter.Track className="h-1.5 bg-border/80">
                    <Meter.Fill />
                  </Meter.Track>
                </Meter>
              </div>
            )}
          </Surface>
        </div>
      </aside>

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Slim Draggable Window Header (48px) */}
        <header
          data-tauri-drag-region
          className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-separator/80 bg-background px-5 select-none"
        >
          <div
            data-tauri-drag-region
            className="flex min-w-0 items-center gap-4"
          >
            <h1
              data-tauri-drag-region
              className="truncate text-[15px] font-semibold tracking-[-0.015em] text-foreground"
            >
              {pageTitle}
            </h1>

            {page.type === "library" && snapshot && (
              <Tabs
                selectedKey={installedFilter}
                onSelectionChange={(key) => {
                  if (
                    key === "all" ||
                    key === "uninstalled" ||
                    key === "installed"
                  ) {
                    onInstalledFilterChange(key as InstalledFilter);
                  }
                }}
                variant="primary"
                className="w-auto"
              >
                <Tabs.ListContainer>
                  <Tabs.List aria-label="按已安装状态筛选" className="p-0.5">
                    <Tabs.Tab id="all" className="h-7 gap-1 px-2.5 text-[12px]">
                      <span>全部</span>
                      <span className="font-mono text-[10.5px] opacity-70 tabular-nums">
                        {libraryTabCounts.all}
                      </span>
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab
                      id="uninstalled"
                      className="h-7 gap-1 px-2.5 text-[12px]"
                    >
                      <span>未安装</span>
                      <span className="font-mono text-[10.5px] opacity-70 tabular-nums">
                        {libraryTabCounts.uninstalled}
                      </span>
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab
                      id="installed"
                      className="h-7 gap-1 px-2.5 text-[12px]"
                    >
                      <span>已安装</span>
                      <span className="font-mono text-[10.5px] opacity-70 tabular-nums">
                        {libraryTabCounts.installed}
                      </span>
                      <Tabs.Indicator />
                    </Tabs.Tab>
                  </Tabs.List>
                </Tabs.ListContainer>
              </Tabs>
            )}
          </div>

          {/* Right Quick Actions + Native-Feel Window Controls */}
          <div className="flex shrink-0 items-center gap-1">
            <Tooltip>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label={resolvedTheme === "dark" ? "切换浅色" : "切换深色"}
                onPress={onToggleTheme}
                className="size-8 rounded-lg text-muted hover:text-foreground [&_svg]:size-3.5"
              >
                {resolvedTheme === "dark" ? <Sun /> : <Moon />}
              </Button>
              <Tooltip.Content>
                {resolvedTheme === "dark" ? "切换浅色" : "切换深色"}
              </Tooltip.Content>
            </Tooltip>

            <Separator orientation="vertical" className="mx-1 h-4" />

            <Tooltip>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label="最小化"
                onPress={() => void getCurrentWindow().minimize()}
                className="size-8 rounded-lg text-muted hover:text-foreground [&_svg]:size-3.5"
              >
                <Minus />
              </Button>
              <Tooltip.Content>最小化</Tooltip.Content>
            </Tooltip>

            <Tooltip>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label={maximized ? "还原窗口" : "最大化窗口"}
                onPress={() => void getCurrentWindow().toggleMaximize()}
                className="size-8 rounded-lg text-muted hover:text-foreground [&_svg]:size-3.5"
              >
                {maximized ? <Copy /> : <Square />}
              </Button>
              <Tooltip.Content>{maximized ? "还原" : "最大化"}</Tooltip.Content>
            </Tooltip>

            <Tooltip>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label="关闭窗口"
                onPress={() => void getCurrentWindow().close()}
                className="size-8 rounded-lg text-muted hover:bg-danger/15 hover:text-danger [&_svg]:size-3.5"
              >
                <X />
              </Button>
              <Tooltip.Content>关闭</Tooltip.Content>
            </Tooltip>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main
          className={`min-h-0 flex-1 overflow-x-hidden ${
            page.type === "library" && snapshot
              ? "overflow-hidden p-4"
              : "scroll-stable overflow-y-auto px-6 py-5"
          }`}
        >
          {!snapshot && !loading ? (
            <div className="flex h-full items-center justify-center">
              <Card className="w-full max-w-md p-6 text-center">
                <Card.Content className="flex flex-col items-center gap-4">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                    <FolderOpen className="size-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-[15px] font-semibold text-foreground">
                      未找到软件仓库目录
                    </div>
                    {error && (
                      <div className="text-xs text-danger">{error}</div>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    onPress={() => void onPickInitialRepo()}
                    className="[&_svg]:size-3.5"
                  >
                    <FolderOpen />
                    选择软件仓库目录
                  </Button>
                </Card.Content>
              </Card>
            </div>
          ) : loading && !snapshot ? (
            <div className="mx-auto grid max-w-[1140px] grid-cols-12 gap-5">
              <div className="col-span-8 space-y-3">
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-[460px] w-full rounded-2xl" />
              </div>
              <div className="col-span-4">
                <Skeleton className="h-[512px] w-full rounded-2xl" />
              </div>
            </div>
          ) : snapshot ? (
            <>
              {page.type === "library" && (
                <HeroLibraryView
                  packages={visibleLibraryPackages}
                  allPackagesCount={totalPackages}
                  installedCount={installedCount}
                  totalSizeBytes={totalSizeBytes}
                  selectedIds={selectedIds}
                  focusedId={focusedId}
                  overrides={snapshot.config.packageOverrides}
                  defaultArchiveAction={snapshot.config.defaultArchiveAction}
                  portableExtractRoot={snapshot.config.portableExtractRoot}
                  profiles={snapshot.config.profiles}
                  categories={snapshot.categories}
                  dropCategoryLabel={dropCategoryLabel}
                  search={search}
                  onSearchChange={onSearchChange}
                  sortKey={sortKey}
                  onSortKeyChange={onSortKeyChange}
                  viewMode={heroViewMode}
                  onViewModeChange={setHeroViewMode}
                  inspectorOpen={inspectorOpen}
                  onToggleInspector={() => setInspectorOpen((v) => !v)}
                  onFocusPackage={setFocusedId}
                  onToggleSelect={handleToggleSelect}
                  onSelectAll={(ids) => setSelectedIds(new Set(ids))}
                  onClearSelection={() => setSelectedIds(new Set())}
                  onQuickAction={(pkg) => void onQuickAction(pkg)}
                  onContextMenu={(e, pkg) => {
                    e.preventDefault();
                    setContextMenu({ x: e.clientX, y: e.clientY, pkg });
                  }}
                  onSaveOverride={(pkgId, ov) =>
                    void onUpdatePackageOverride(pkgId, ov)
                  }
                  onBatchAddToProfile={(ids) => setAddToProfileIds(ids)}
                  onBatchTrash={(ids) => setConfirmTrashIds(ids)}
                  onStartBatchQueue={(ids, mode) =>
                    void handleStartQueueAndNavigate(ids, mode)
                  }
                  onOpenProfile={(pid) => navigate({ type: "profile", id: pid })}
                  onCreateProfile={() => setEditingProfile("new")}
                  onCreateCategory={() => setCreatingCategory(true)}
                  {...packageActions}
                />
              )}

              {page.type === "profile" && activeProfile && (
                <HeroProfileView
                  profile={activeProfile}
                  packages={profilePackages}
                  overrides={snapshot.config.packageOverrides}
                  skipInstalled={skipInstalledInProfile}
                  onSkipInstalledChange={setSkipInstalledInProfile}
                  onDeploy={handleDeployProfile}
                  onReorder={(from, to) =>
                    void onReorderProfile(activeProfile.id, from, to)
                  }
                  onRemoveItem={(pkgId) =>
                    void onRemoveFromProfile(activeProfile.id, pkgId)
                  }
                  onQuickAction={(pkg) => void onQuickAction(pkg)}
                  onEditProfile={() => setEditingProfile(activeProfile)}
                  onDeleteProfile={() => setConfirmDeleteProfile(activeProfile)}
                  onGoLibrary={() =>
                    navigate({ type: "library", categoryId: null })
                  }
                />
              )}

              {page.type === "queue" && (
                <HeroQueueView
                  queue={queue}
                  onPause={onPauseQueue}
                  onResume={onResumeQueue}
                  onSkip={onSkipQueueItem}
                  onCancel={onCancelQueue}
                  onClear={() => void onClearQueue()}
                  onGoLibrary={() =>
                    navigate({ type: "library", categoryId: null })
                  }
                />
              )}

              {page.type === "duplicates" && (
                <HeroDuplicatesView
                  groups={snapshot.duplicates}
                  packageMap={packageMap}
                  search={search}
                  onSearchChange={onSearchChange}
                  onTrashItems={(ids) => setConfirmTrashIds(ids)}
                  onRevealItem={onRevealPackage}
                />
              )}

              {page.type === "settings" && (
                <HeroSettingsView
                  repoPath={snapshot.repoPath}
                  packageCount={totalPackages}
                  installedCount={installedCount}
                  totalSizeBytes={totalSizeBytes}
                  appVersion={appVersion}
                  config={snapshot.config ?? EMPTY_CONFIG}
                  uiStyle={uiStyle}
                  appPrefs={appPrefs}
                  updateStatus={updateStatus}
                  onChangeUiStyle={onChangeUiStyle}
                  onChangeTheme={onChangeTheme}
                  onSwitchRepo={(path) => void onSelectRepoPath(path)}
                  onRevealRepo={onRevealRepo}
                  onUpdateConfig={(next) => void onUpdateConfig(next)}
                  onSaveProxy={onSaveProxy}
                  onSaveAutoCheck={onSaveAutoCheck}
                  onCheckUpdate={async () => {
                    await onCheckUpdate(true);
                  }}
                  onOpenUpdateDialog={() => onUpdateDialogOpenChange(true)}
                  onNotify={onNotify}
                />
              )}
            </>
          ) : null}
        </main>
      </div>

      {/* Native File Drag-and-Drop Overlay */}
      {isDragOver && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/75 backdrop-blur-xs">
          <Card className="flex flex-col items-center gap-3 border-2 border-dashed border-accent px-10 py-8 shadow-(--overlay-shadow)">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <UploadCloud className="size-6" />
            </div>
            <div className="text-[14px] font-semibold text-foreground">
              松手导入至「{dropCategoryLabel}」
            </div>
          </Card>
        </div>
      )}

      {/* Custom Right-Click Context Menu */}
      <HeroContextMenu
        menu={contextMenu}
        onClose={() => setContextMenu(null)}
        {...packageActions}
      />

      {/* Modals & Confirmation Dialogs */}
      <HeroRenameModal
        pkg={renamePkg}
        onClose={() => setRenamePkg(null)}
        onConfirm={(targetPkg, newName) =>
          void onRenamePackage(targetPkg, newName)
        }
      />

      <HeroMoveCategoryModal
        pkg={movePkg}
        categories={snapshot?.categories ?? []}
        onClose={() => setMovePkg(null)}
        onSelectCategory={(targetPkg, catId) =>
          void onMovePackage(targetPkg, catId)
        }
      />

      <HeroCreateCategoryModal
        open={creatingCategory}
        onClose={() => setCreatingCategory(false)}
        onConfirm={(name) =>
          void onCreateCategory(name).then((id) => {
            if (id) navigate({ type: "library", categoryId: id });
          })
        }
      />

      <HeroProfileEditorModal
        target={editingProfile}
        onClose={() => setEditingProfile(null)}
        onSave={(name, icon) => {
          if (!editingProfile) return;
          void onSaveProfile(editingProfile, name, icon).then((newId) => {
            if (editingProfile === "new" && newId) {
              navigate({ type: "profile", id: newId });
            }
          });
        }}
      />

      <HeroAddToProfileModal
        profiles={snapshot?.config.profiles ?? []}
        packageIds={addToProfileIds}
        onClose={() => setAddToProfileIds(null)}
        onAddToExisting={(pid, ids) => void onAddToExistingProfile(pid, ids)}
        onCreateAndAdd={(name, ids) => void onCreateAndAddProfile(name, ids)}
      />

      <HeroAppUpdateDialog
        open={updateDialogOpen}
        status={updateStatus}
        onOpenChange={onUpdateDialogOpenChange}
        onStartDownload={onStartUpdateDownload}
        onCancelDownload={onCancelUpdateDownload}
        onApplyUpdate={onApplyUpdate}
        onSkipVersion={onSkipUpdateVersion}
        onExportManual={onExportManualUpdate}
        onRelaunchAdmin={onRelaunchAdmin}
        onRetryCheck={async () => {
          const st = await onCheckUpdate(false);
          if (st?.phase === "up_to_date") {
            onUpdateDialogOpenChange(false);
          }
        }}
      />

      <HeroConfirmAlertDialog
        open={Boolean(confirmTrashIds)}
        title={
          singleTrashPkg
            ? `将「${singleTrashPkg.displayName}」移入回收站？`
            : `将 ${trashTargetIds.length} 个文件移入回收站？`
        }
        description="文件将移动到 Windows 系统回收站，可在回收站中恢复；仓库列表将在操作后自动刷新。"
        confirmLabel="移入回收站"
        onCancel={() => setConfirmTrashIds(null)}
        onConfirm={() => void executeTrash()}
      />

      <HeroConfirmAlertDialog
        open={Boolean(confirmDeleteProfile)}
        title={`删除装机方案「${
          confirmDeleteProfile?.name ?? lastDeleteProfileRef.current
        }」？`}
        description="删除后仅移除方案配置，不会删除软件仓库内的任何安装包文件。"
        confirmLabel="删除方案"
        onCancel={() => setConfirmDeleteProfile(null)}
        onConfirm={() => void executeDeleteProfile()}
      />

      <Toast.Provider placement="bottom end" />
    </div>
  );
}
