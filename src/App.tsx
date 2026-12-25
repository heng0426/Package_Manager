import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { AnimatePresence, motion } from "motion/react";
import {
  FolderOpen,
  Pencil,
  Play,
  Trash2,
  UploadCloud,
  Zap,
} from "lucide-react";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from "@/components/liquid-glass/glass-button-group";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { GlassToaster, toast } from "@/components/liquid-glass/glass-toast";
import {
  CreateCategoryModal,
  MoveCategoryModal,
  RenameModal,
} from "./components/ActionModals";
import { AppUpdateDialog } from "./components/AppUpdateDialog";
import { ContextMenu } from "./components/ContextMenu";
import { DuplicatesView } from "./components/DuplicatesView";
import { FloatingActionBar } from "./components/FloatingActionBar";
import { PackageGrid } from "./components/PackageGrid";
import { PackageList } from "./components/PackageList";
import type { PackageActionHandlers } from "./components/PackageMenuItems";
import { PackageOptionsSheet } from "./components/PackageOptionsSheet";
import {
  AddToProfileModal,
  ProfileEditorModal,
} from "./components/ProfileModal";
import { QueueDrawer } from "./components/QueueDrawer";
import { SettingsSheet } from "./components/SettingsSheet";
import { Sidebar } from "./components/Sidebar";
import { TitleBar } from "./components/TitleBar";
import { Toolbar } from "./components/Toolbar";
import { useQueue } from "./hooks/useQueue";
import { useRepo } from "./hooks/useRepo";
import { readCachedThemeMode, useTheme } from "./hooks/useTheme";
import { api, pickFolder } from "./lib/tauri";
import type {
  AppConfig,
  AppPrefs,
  AppUpdateStatus,
  DeployProfile,
  InstalledFilter,
  NavTarget,
  PackageItem,
  SortKey,
  ViewMode,
} from "./types";

const EMPTY_CONFIG: AppConfig = {
  portableExtractRoot: "",
  defaultArchiveAction: "open",
  theme: "system",
  profiles: [],
  packageOverrides: {},
};

export default function App() {
  const notify = useCallback(
    (text: string, tone: "info" | "success" | "error" = "info") => {
      if (tone === "success") toast.success(text);
      else if (tone === "error") toast.error(text);
      else toast.info(text);
    },
    [],
  );

  const {
    snapshot,
    loading,
    error,
    rescan,
    selectRepoPath,
    updateConfig,
    updateProfiles,
    updatePackageOverride,
  } = useRepo(notify);

  const queueCtrl = useQueue(rescan, notify);
  const [cachedTheme] = useState(readCachedThemeMode);
  const themeMode = snapshot?.config.theme ?? cachedTheme;
  const resolvedTheme = useTheme(themeMode);

  const [nav, setNav] = useState<NavTarget>({ type: "all" });
  const [search, setSearch] = useState("");
  const [installedFilter, setInstalledFilter] =
    useState<InstalledFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const lastSelectedRef = useRef<string | null>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);

  const [skipInstalledInProfile, setSkipInstalledInProfile] = useState(true);
  const [isDragOver, setIsDragOver] = useState(false);

  // Modals & Popovers
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    pkg: PackageItem;
  } | null>(null);
  const [optionsPkg, setOptionsPkg] = useState<PackageItem | null>(null);
  const [renamePkg, setRenamePkg] = useState<PackageItem | null>(null);
  const [movePkg, setMovePkg] = useState<PackageItem | null>(null);
  const [addToProfileIds, setAddToProfileIds] = useState<string[] | null>(null);
  const [editingProfile, setEditingProfile] = useState<
    DeployProfile | "new" | null
  >(null);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [appPrefs, setAppPrefs] = useState<AppPrefs>({
    proxy: { mode: "system", url: "" },
    update: { autoCheck: true, skippedVersion: "", lastCheckedAt: 0 },
  });
  const [updateStatus, setUpdateStatus] = useState<AppUpdateStatus | null>(null);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);

  useEffect(() => {
    void api.getAppPrefs().then(setAppPrefs).catch(() => {});
    void api.getAppUpdateState().then(setUpdateStatus).catch(() => {});
    void api
      .consumePostUpdateNotice()
      .then((notice) => {
        if (notice) notify(notice, "success");
      })
      .catch(() => {});
    let unlistenUpdate: (() => void) | undefined;
    void api.onAppUpdateState(setUpdateStatus).then((fn) => {
      unlistenUpdate = fn;
    });
    return () => {
      unlistenUpdate?.();
    };
  }, [notify]);

  // Alert confirmations
  const [confirmTrashIds, setConfirmTrashIds] = useState<string[] | null>(null);
  const lastTrashIdsRef = useRef<string[]>([]);
  if (confirmTrashIds) lastTrashIdsRef.current = confirmTrashIds;

  const [confirmDeleteProfile, setConfirmDeleteProfile] =
    useState<DeployProfile | null>(null);
  const lastDeleteProfileNameRef = useRef("");
  if (confirmDeleteProfile) {
    lastDeleteProfileNameRef.current = confirmDeleteProfile.name;
  }

  const packageMap = useMemo(() => {
    const map = new Map<string, PackageItem>();
    for (const p of snapshot?.packages ?? []) {
      map.set(p.id, p);
    }
    return map;
  }, [snapshot]);

  const activeProfile = useMemo(() => {
    if (nav.type !== "profile" || !snapshot) return null;
    return snapshot.config.profiles.find((p) => p.id === nav.id) ?? null;
  }, [nav, snapshot]);

  // Target category for drag-and-drop import
  const dropCategoryId = useMemo(() => {
    if (nav.type === "category") return nav.id;
    const other = snapshot?.categories.find((c) => c.name.includes("其他"));
    return other?.id ?? snapshot?.categories[0]?.id ?? "";
  }, [nav, snapshot]);

  const dropCategoryLabel = useMemo(() => {
    const found = snapshot?.categories.find((c) => c.id === dropCategoryId);
    return found?.name ?? "仓库根目录";
  }, [snapshot, dropCategoryId]);

  // Listen for native Tauri drag-and-drop file imports
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void getCurrentWebview()
      .onDragDropEvent(async (event) => {
        if (event.payload.type === "enter" || event.payload.type === "over") {
          setIsDragOver(true);
        } else if (event.payload.type === "leave") {
          setIsDragOver(false);
        } else if (event.payload.type === "drop") {
          setIsDragOver(false);
          const paths = event.payload.paths;
          if (!paths.length || !snapshot) return;
          try {
            const imported = await api.importFiles(paths, dropCategoryId);
            if (imported.length > 0) {
              notify(`已导入 ${imported.length} 个文件至「${dropCategoryLabel}」`, "success");
              await rescan();
            }
          } catch (e) {
            notify(String(e), "error");
          }
        }
      })
      .then((fn) => {
        unlisten = fn;
      });
    return () => {
      unlisten?.();
    };
  }, [snapshot, dropCategoryId, dropCategoryLabel, notify, rescan]);

  const visiblePackages = useMemo(() => {
    if (!snapshot) return [];
    let list: PackageItem[] = [];

    if (nav.type === "profile") {
      if (!activeProfile) return [];
      list = activeProfile.items
        .map((id) => packageMap.get(id))
        .filter((p): p is PackageItem => Boolean(p));
    } else if (nav.type === "category") {
      list = snapshot.packages.filter((p) => p.categoryId === nav.id);
    } else if (nav.type === "uninstalled") {
      list = snapshot.packages.filter((p) => !p.installed);
    } else {
      list = snapshot.packages;
    }

    if (nav.type !== "uninstalled" && nav.type !== "profile") {
      if (installedFilter === "uninstalled") {
        list = list.filter((p) => !p.installed);
      } else if (installedFilter === "installed") {
        list = list.filter((p) => p.installed);
      }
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

    if (nav.type === "profile") {
      return list;
    }

    const sorted = [...list];
    if (sortKey === "size") {
      sorted.sort((a, b) => b.sizeBytes - a.sizeBytes);
    } else if (sortKey === "modified") {
      sorted.sort((a, b) => b.modifiedAt - a.modifiedAt);
    } else {
      sorted.sort((a, b) =>
        a.displayName.localeCompare(b.displayName, "zh-CN", { sensitivity: "base" }),
      );
    }
    return sorted;
  }, [snapshot, nav, activeProfile, packageMap, installedFilter, search, sortKey]);

  const filteredDuplicates = useMemo(() => {
    if (!snapshot) return [];
    const q = search.trim().toLowerCase();
    if (!q) return snapshot.duplicates;
    return snapshot.duplicates.filter(
      (g) =>
        g.displayName.toLowerCase().includes(q) ||
        g.itemIds.some((id) => id.toLowerCase().includes(q)),
    );
  }, [snapshot, search]);

  // Keyboard shortcuts: Escape clears selection, Ctrl+A selects visible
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
        if (nav.type !== "duplicates" && visiblePackages.length > 0) {
          e.preventDefault();
          setSelectedIds(new Set(visiblePackages.map((p) => p.id)));
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [nav.type, visiblePackages]);

  const handleSelectNav = (next: NavTarget) => {
    setNav(next);
    setSelectedIds(new Set());
    lastSelectedRef.current = null;
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  };

  const handleToggleSelect = (id: string, shiftKey: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (shiftKey && lastSelectedRef.current) {
        const ids = visiblePackages.map((p) => p.id);
        const start = ids.indexOf(lastSelectedRef.current);
        const end = ids.indexOf(id);
        if (start !== -1 && end !== -1) {
          const [lo, hi] = start < end ? [start, end] : [end, start];
          for (let i = lo; i <= hi; i++) next.add(ids[i]);
          return next;
        }
      }
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      lastSelectedRef.current = id;
      return next;
    });
  };

  const handleQuickAction = async (pkg: PackageItem) => {
    if (!snapshot) return;
    if (pkg.kind === "archive") {
      const ov = snapshot.config.packageOverrides[pkg.id];
      const action = ov?.archiveAction ?? snapshot.config.defaultArchiveAction;
      if (action === "extract") {
        await handleExtractPackage(pkg);
        return;
      }
    }
    try {
      await api.launchPackage(pkg.id, null, true);
      notify(`已启动 ${pkg.displayName}`, "success");
    } catch (e) {
      notify(String(e), "error");
    }
  };

  const handleLaunchPackage = async (pkg: PackageItem, admin = false) => {
    try {
      await api.launchPackage(pkg.id, admin ? true : null, true);
      notify(`已启动 ${pkg.displayName}`, "success");
    } catch (e) {
      notify(String(e), "error");
    }
  };

  const handleExtractPackage = async (pkg: PackageItem) => {
    try {
      notify(`正在解压 ${pkg.displayName}...`, "info");
      const dest = await api.extractPackage(pkg.id, null);
      notify(`已解压至 ${dest}`, "success");
    } catch (e) {
      notify(String(e), "error");
    }
  };

  const requestTrash = (ids: string[]) => {
    if (!ids.length) return;
    setConfirmTrashIds(ids);
  };

  const executeTrash = async () => {
    const ids = confirmTrashIds;
    if (!ids?.length) return;
    setConfirmTrashIds(null);
    try {
      const count = await api.trashPackages(ids);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of ids) next.delete(id);
        return next;
      });
      notify(`已将 ${count} 个文件移入回收站`, "success");
      await rescan();
    } catch (e) {
      notify(String(e), "error");
    }
  };

  const handleRename = async (pkg: PackageItem, newName: string) => {
    try {
      await api.renamePackage(pkg.id, newName);
      notify("已重命名", "success");
      await rescan();
    } catch (e) {
      notify(String(e), "error");
    }
  };

  const handleMove = async (pkg: PackageItem, targetCategoryId: string) => {
    try {
      await api.movePackage(pkg.id, targetCategoryId);
      notify("已移动分类", "success");
      await rescan();
    } catch (e) {
      notify(String(e), "error");
    }
  };

  const handleCreateCategory = async (folderName: string) => {
    try {
      const id = await api.createCategory(folderName);
      notify(`已创建分类「${id}」`, "success");
      await rescan();
      setNav({ type: "category", id });
    } catch (e) {
      notify(String(e), "error");
    }
  };

  const handleSaveProfile = async (name: string, icon: string) => {
    if (!snapshot) return;
    const profiles = [...snapshot.config.profiles];
    if (editingProfile === "new") {
      const id = `profile-${Date.now()}`;
      profiles.push({ id, name, icon, items: [] });
      await updateProfiles(profiles);
      setNav({ type: "profile", id });
      notify(`已创建方案「${name}」`, "success");
    } else if (editingProfile) {
      const updated = profiles.map((p) =>
        p.id === editingProfile.id ? { ...p, name, icon } : p,
      );
      await updateProfiles(updated);
      notify("方案已更新", "success");
    }
  };

  const executeDeleteProfile = async () => {
    if (!snapshot || !confirmDeleteProfile) return;
    const target = confirmDeleteProfile;
    setConfirmDeleteProfile(null);
    const updated = snapshot.config.profiles.filter((p) => p.id !== target.id);
    await updateProfiles(updated);
    setNav({ type: "all" });
    notify(`已删除方案「${target.name}」`, "info");
  };

  const handleAddToExistingProfile = async (profileId: string, ids: string[]) => {
    if (!snapshot) return;
    const updated = snapshot.config.profiles.map((p) => {
      if (p.id !== profileId) return p;
      const merged = [...p.items];
      for (const id of ids) {
        if (!merged.includes(id)) merged.push(id);
      }
      return { ...p, items: merged };
    });
    await updateProfiles(updated);
    notify(`已加入方案`, "success");
  };

  const handleCreateAndAddProfile = async (name: string, ids: string[]) => {
    if (!snapshot) return;
    const id = `profile-${Date.now()}`;
    const updated = [
      ...snapshot.config.profiles,
      { id, name, icon: "sparkles", items: ids },
    ];
    await updateProfiles(updated);
    notify(`已新建方案「${name}」并加入 ${ids.length} 项`, "success");
  };

  const handleReorderProfile = async (fromIdx: number, toIdx: number) => {
    if (!snapshot || !activeProfile) return;
    const items = [...activeProfile.items];
    const [moved] = items.splice(fromIdx, 1);
    items.splice(toIdx, 0, moved);
    const updated = snapshot.config.profiles.map((p) =>
      p.id === activeProfile.id ? { ...p, items } : p,
    );
    await updateProfiles(updated);
  };

  const handleRemoveFromProfile = async (pkgId: string) => {
    if (!snapshot || !activeProfile) return;
    const updated = snapshot.config.profiles.map((p) =>
      p.id === activeProfile.id
        ? { ...p, items: p.items.filter((i) => i !== pkgId) }
        : p,
    );
    await updateProfiles(updated);
  };

  const handleDeployProfile = (mode: "sequential" | "parallel") => {
    if (!activeProfile) return;
    const targetIds = visiblePackages
      .filter((p) => (skipInstalledInProfile ? !p.installed : true))
      .map((p) => p.id);
    if (targetIds.length === 0) {
      notify("方案内所有软件均已安装", "info");
      return;
    }
    void queueCtrl.start(targetIds, mode, true);
  };

  const handleToggleTheme = () => {
    if (!snapshot) return;
    const next = resolvedTheme === "dark" ? "light" : "dark";
    void updateConfig({ ...snapshot.config, theme: next });
  };

  const handlePickInitialRepo = async () => {
    const picked = await pickFolder("选择软件仓库根目录");
    if (picked) await selectRepoPath(picked);
  };

  const viewTitle = useMemo(() => {
    if (nav.type === "all") return "全部软件";
    if (nav.type === "uninstalled") return "未安装";
    if (nav.type === "duplicates") return "重复检测";
    if (nav.type === "profile") return activeProfile?.name ?? "装机方案";
    return (
      snapshot?.categories.find((c) => c.id === nav.id)?.name ?? nav.id
    );
  }, [nav, activeProfile, snapshot]);

  const orderedSelectedIds = useMemo(() => {
    const visibleOrder = visiblePackages
      .filter((p) => selectedIds.has(p.id))
      .map((p) => p.id);
    const extras = [...selectedIds].filter((id) => !visibleOrder.includes(id));
    return [...visibleOrder, ...extras];
  }, [visiblePackages, selectedIds]);

  const allVisibleSelected =
    visiblePackages.length > 0 &&
    visiblePackages.every((p) => selectedIds.has(p.id));

  const uninstalledCount = useMemo(
    () => (snapshot?.packages ?? []).filter((p) => !p.installed).length,
    [snapshot],
  );

  const trashTargetIds = confirmTrashIds ?? lastTrashIdsRef.current;
  const singleTrashPkg =
    trashTargetIds.length === 1 ? packageMap.get(trashTargetIds[0]) : undefined;

  const packageActionHandlers: PackageActionHandlers = {
    onLaunch: (pkg, admin) => void handleLaunchPackage(pkg, admin),
    onExtract: (pkg) => void handleExtractPackage(pkg),
    onOpenOptions: (pkg) => setOptionsPkg(pkg),
    onAddToProfile: (pkg) => setAddToProfileIds([pkg.id]),
    onMove: (pkg) => setMovePkg(pkg),
    onRename: (pkg) => setRenamePkg(pkg),
    onReveal: (pkg) => void api.revealInExplorer(pkg.fullPath),
    onTrash: (pkg) => requestTrash([pkg.id]),
  };

  return (
    <div className="app-ambient-bg flex h-screen flex-col overflow-hidden text-[var(--text-primary)]">
      <TitleBar
        repoPath={snapshot?.repoPath ?? null}
        onRevealRepo={() => {
          if (snapshot) void api.revealInExplorer(snapshot.repoPath);
        }}
      />

      {!snapshot && !loading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-[var(--accent-soft)] text-[var(--accent)]">
            <FolderOpen size={30} />
          </div>
          <div className="text-[16px] font-semibold">未找到软件仓库目录</div>
          {error && (
            <div className="text-[13px] text-[var(--red)]">{error}</div>
          )}
          <GlassButton
            size="md"
            material="tinted"
            onClick={() => void handlePickInitialRepo()}
            icon={<FolderOpen />}
            iconPosition="start"
            className="bg-[#007AFF] text-white dark:bg-[#0A84FF]"
          >
            选择仓库目录
          </GlassButton>
        </div>
      ) : (
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <Sidebar
            nav={nav}
            onSelectNav={handleSelectNav}
            totalCount={snapshot?.packages.length ?? 0}
            uninstalledCount={uninstalledCount}
            duplicateCount={snapshot?.duplicates.length ?? 0}
            profiles={snapshot?.config.profiles ?? []}
            categories={snapshot?.categories ?? []}
            resolvedTheme={resolvedTheme}
            hasUpdateBadge={Boolean(
              updateStatus?.latestWindows &&
                (!updateStatus.skipped || updateStatus.phase === "ready_to_install"),
            )}
            onToggleTheme={handleToggleTheme}
            onOpenSettings={() => setSettingsOpen(true)}
            onRefresh={() => {
              void rescan().then(() => notify("已刷新仓库与已装状态", "success"));
            }}
            onCreateProfile={() => setEditingProfile("new")}
            onCreateCategory={() => setCreatingCategory(true)}
          />

          <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
            <Toolbar
              title={viewTitle}
              count={
                nav.type === "duplicates"
                  ? filteredDuplicates.length
                  : visiblePackages.length
              }
              search={search}
              onSearchChange={setSearch}
              showInstalledSegment={
                nav.type === "all" || nav.type === "category"
              }
              installedFilter={installedFilter}
              onInstalledFilterChange={setInstalledFilter}
              sortKey={sortKey}
              onSortKeyChange={setSortKey}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              showViewControls={
                nav.type !== "duplicates" && nav.type !== "profile"
              }
              queue={queueCtrl.queue}
              onOpenQueue={() => queueCtrl.setDrawerOpen(true)}
            />

            {/* Deploy Profile Action Bar */}
            {nav.type === "profile" && activeProfile && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[var(--bg-surface)] px-6 py-3 backdrop-blur-md">
                <div className="flex flex-wrap items-center gap-2.5">
                  <GlassButton
                    size="sm"
                    material="tinted"
                    onClick={() => handleDeployProfile("sequential")}
                    icon={<Play fill="currentColor" />}
                    iconPosition="start"
                    className="bg-[#007AFF] text-white dark:bg-[#0A84FF]"
                  >
                    一键队列安装
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    material="clear"
                    onClick={() => handleDeployProfile("parallel")}
                    icon={<Zap />}
                    iconPosition="start"
                  >
                    全部同时打开
                  </GlassButton>

                  <div className="ml-1">
                    <Switch
                      size="sm"
                      color="#007AFF"
                      checked={skipInstalledInProfile}
                      onChange={setSkipInstalledInProfile}
                      label="跳过已安装"
                    />
                  </div>
                </div>

                <GlassButtonGroup
                  size="sm"
                  material="clear"
                  aria-label="方案管理"
                >
                  <GlassButtonGroupItem
                    onClick={() => setEditingProfile(activeProfile)}
                  >
                    <Pencil />
                    <span>编辑</span>
                  </GlassButtonGroupItem>
                  <GlassButtonGroupSeparator />
                  <GlassButtonGroupItem
                    onClick={() => setConfirmDeleteProfile(activeProfile)}
                    className="text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                  >
                    <Trash2 />
                    <span>删除</span>
                  </GlassButtonGroupItem>
                </GlassButtonGroup>
              </div>
            )}

            {/* Main Scroll Viewport */}
            <div
              ref={mainScrollRef}
              className="flex-1 overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable] px-6 pt-5"
            >
              {loading && !snapshot ? (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(236px,1fr))] gap-3.5">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-[112px] animate-pulse rounded-[16px] bg-[var(--bg-surface)]"
                    />
                  ))}
                </div>
              ) : nav.type === "duplicates" ? (
                <DuplicatesView
                  groups={filteredDuplicates}
                  packageMap={packageMap}
                  onTrashItem={(pkg) => requestTrash([pkg.id])}
                  onRevealItem={(pkg) => void api.revealInExplorer(pkg.fullPath)}
                />
              ) : visiblePackages.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center gap-2 text-[var(--text-tertiary)]">
                  <span className="text-[14px] font-medium text-[var(--text-secondary)]">
                    {nav.type === "profile"
                      ? "此方案暂无软件，可在软件列表勾选后点「加入方案」"
                      : "没有匹配的软件包"}
                  </span>
                </div>
              ) : nav.type === "profile" || viewMode === "list" ? (
                <PackageList
                  packages={visiblePackages}
                  selectedIds={selectedIds}
                  overrides={snapshot?.config.packageOverrides ?? {}}
                  scrollContainerRef={mainScrollRef}
                  reorderable={nav.type === "profile"}
                  onReorder={(from, to) => void handleReorderProfile(from, to)}
                  onRemoveFromProfile={
                    nav.type === "profile"
                      ? (id) => void handleRemoveFromProfile(id)
                      : undefined
                  }
                  onToggleSelect={handleToggleSelect}
                  onQuickAction={(pkg) => void handleQuickAction(pkg)}
                  onContextMenu={(e, pkg) => {
                    e.preventDefault();
                    setContextMenu({ x: e.clientX, y: e.clientY, pkg });
                  }}
                  {...packageActionHandlers}
                />
              ) : (
                <PackageGrid
                  packages={visiblePackages}
                  selectedIds={selectedIds}
                  overrides={snapshot?.config.packageOverrides ?? {}}
                  scrollContainerRef={mainScrollRef}
                  onToggleSelect={handleToggleSelect}
                  onQuickAction={(pkg) => void handleQuickAction(pkg)}
                  onContextMenu={(e, pkg) => {
                    e.preventDefault();
                    setContextMenu({ x: e.clientX, y: e.clientY, pkg });
                  }}
                  {...packageActionHandlers}
                />
              )}
            </div>
          </main>

          {/* Drag-and-Drop Import Overlay */}
          <AnimatePresence>
            {isDragOver && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[var(--accent)]/12 backdrop-blur-sm"
              >
                <GlassCard
                  className="relative flex flex-col items-center gap-2.5 rounded-[24px]! px-10 py-8"
                >
                  <UploadCloud size={36} className="text-[var(--accent)]" />
                  <div className="text-[15px] font-semibold text-[var(--text-primary)]">
                    松手导入至「{dropCategoryLabel}」
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Dynamic Island Floating Selection Action Bar */}
      <FloatingActionBar
        selectedCount={selectedIds.size}
        allSelected={allVisibleSelected}
        onStartSequential={() => {
          void queueCtrl.start(orderedSelectedIds, "sequential", true);
          setSelectedIds(new Set());
        }}
        onStartParallel={() => {
          void queueCtrl.start(orderedSelectedIds, "parallel", true);
          setSelectedIds(new Set());
        }}
        onAddToProfile={() => setAddToProfileIds(orderedSelectedIds)}
        onToggleSelectAll={() => {
          if (allVisibleSelected) {
            setSelectedIds(new Set());
          } else {
            setSelectedIds(new Set(visiblePackages.map((p) => p.id)));
          }
        }}
        onTrashSelected={() => requestTrash(orderedSelectedIds)}
        onClearSelection={() => setSelectedIds(new Set())}
      />

      {/* Slide-over Queue Drawer */}
      <QueueDrawer
        open={queueCtrl.drawerOpen}
        queue={queueCtrl.queue}
        onClose={() => queueCtrl.setDrawerOpen(false)}
        onPause={queueCtrl.pause}
        onResume={queueCtrl.resume}
        onSkip={queueCtrl.skip}
        onCancel={queueCtrl.cancel}
        onClear={() => void queueCtrl.clear()}
      />

      {/* Right-click Context Menu */}
      <ContextMenu
        menu={contextMenu}
        onClose={() => setContextMenu(null)}
        {...packageActionHandlers}
      />

      {/* Package Options Sheet */}
      <PackageOptionsSheet
        pkg={optionsPkg}
        initial={
          optionsPkg && snapshot
            ? snapshot.config.packageOverrides[optionsPkg.id]
            : undefined
        }
        defaultArchiveAction={
          snapshot?.config.defaultArchiveAction ?? "open"
        }
        portableExtractRoot={snapshot?.config.portableExtractRoot ?? ""}
        onClose={() => setOptionsPkg(null)}
        onSave={(pkgId, ov) => void updatePackageOverride(pkgId, ov)}
      />

      {/* Profile Modals */}
      <ProfileEditorModal
        target={editingProfile}
        onClose={() => setEditingProfile(null)}
        onSave={(name, icon) => void handleSaveProfile(name, icon)}
      />

      <AddToProfileModal
        profiles={snapshot?.config.profiles ?? []}
        packageIds={addToProfileIds}
        onClose={() => setAddToProfileIds(null)}
        onAddToExisting={(pid, ids) =>
          void handleAddToExistingProfile(pid, ids)
        }
        onCreateAndAdd={(name, ids) =>
          void handleCreateAndAddProfile(name, ids)
        }
      />

      {/* File Management Modals */}
      <RenameModal
        pkg={renamePkg}
        onClose={() => setRenamePkg(null)}
        onConfirm={(targetPkg, newName) => void handleRename(targetPkg, newName)}
      />

      <MoveCategoryModal
        pkg={movePkg}
        categories={snapshot?.categories ?? []}
        onClose={() => setMovePkg(null)}
        onSelectCategory={(targetPkg, catId) =>
          void handleMove(targetPkg, catId)
        }
      />

      <CreateCategoryModal
        open={creatingCategory}
        onClose={() => setCreatingCategory(false)}
        onConfirm={(name) => void handleCreateCategory(name)}
      />

      {/* Settings Sheet */}
      <SettingsSheet
        open={settingsOpen && Boolean(snapshot)}
        repoPath={snapshot?.repoPath ?? ""}
        config={snapshot?.config ?? EMPTY_CONFIG}
        appPrefs={appPrefs}
        updateStatus={updateStatus}
        onClose={() => setSettingsOpen(false)}
        onSwitchRepo={(path) => {
          setSettingsOpen(false);
          void selectRepoPath(path);
        }}
        onUpdateConfig={(next) => void updateConfig(next)}
        onSaveProxy={async (proxyCfg) => {
          const next = await api.saveProxyConfig(proxyCfg);
          setAppPrefs(next);
        }}
        onSaveAutoCheck={async (autoCheck) => {
          const next = await api.saveUpdateSettings(autoCheck);
          setAppPrefs(next);
        }}
        onCheckUpdate={async () => {
          try {
            const st = await api.checkAppUpdate();
            setUpdateStatus(st);
            if (st.phase === "available" || st.phase === "ready_to_install") {
              setSettingsOpen(false);
              setUpdateDialogOpen(true);
            } else if (st.phase === "up_to_date") {
              notify(`当前已是最新版本 V${st.currentVersion}`, "info");
            } else if (st.phase === "error") {
              notify(st.error ?? "检查更新失败", "error");
            }
          } catch (e) {
            notify(String(e), "error");
          }
        }}
        onOpenUpdateDialog={() => {
          setSettingsOpen(false);
          setUpdateDialogOpen(true);
        }}
        onNotify={notify}
      />

      <AppUpdateDialog
        open={updateDialogOpen}
        status={updateStatus}
        onOpenChange={setUpdateDialogOpen}
        onStartDownload={async () => {
          try {
            await api.startAppUpdateDownload();
          } catch (e) {
            notify(String(e), "error");
          }
        }}
        onCancelDownload={async () => {
          try {
            const st = await api.cancelAppUpdate();
            setUpdateStatus(st);
          } catch (e) {
            notify(String(e), "error");
          }
        }}
        onApplyUpdate={async () => {
          try {
            await api.applyAppUpdate();
          } catch (e) {
            notify(String(e), "error");
          }
        }}
        onSkipVersion={async (version) => {
          try {
            const st = await api.skipAppUpdateVersion(version);
            setUpdateStatus(st);
            notify(`已跳过 V${version}`, "info");
          } catch (e) {
            notify(String(e), "error");
          }
        }}
        onExportManual={async () => {
          try {
            const dest = await api.exportStagedWindowsUpdate();
            notify(`已导出至 ${dest}`, "success");
          } catch (e) {
            notify(String(e), "error");
          }
        }}
        onRelaunchAdmin={async () => {
          try {
            await api.relaunchAsAdmin();
          } catch (e) {
            notify(String(e), "error");
          }
        }}
        onRetryCheck={async () => {
          try {
            const st = await api.checkAppUpdate();
            setUpdateStatus(st);
            if (st.phase === "up_to_date") {
              notify(`当前已是最新版本 V${st.currentVersion}`, "info");
              setUpdateDialogOpen(false);
            }
          } catch (e) {
            notify(String(e), "error");
          }
        }}
      />

      {/* Alert Confirmation: Trash Packages */}
      <GlassDialog
        alert
        open={Boolean(confirmTrashIds)}
        onOpenChange={(open) => {
          if (!open) setConfirmTrashIds(null);
        }}
      >
        <GlassDialogContent>
          <GlassDialogTitle>
            {singleTrashPkg
              ? `将「${singleTrashPkg.displayName}」移入回收站？`
              : `将 ${trashTargetIds.length} 个文件移入回收站？`}
          </GlassDialogTitle>
          <GlassDialogDescription>
            文件将移动到系统回收站，可在回收站中恢复；仓库列表将在操作后自动刷新。
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassButton
              type="button"
              size="lg"
              material="clear"
              onClick={() => setConfirmTrashIds(null)}
            >
              取消
            </GlassButton>
            <GlassButton
              type="button"
              size="lg"
              material="tinted"
              onClick={() => void executeTrash()}
              className="bg-[#FF3B30] text-white dark:bg-[#FF453A]"
            >
              移入回收站
            </GlassButton>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      {/* Alert Confirmation: Delete Profile */}
      <GlassDialog
        alert
        open={Boolean(confirmDeleteProfile)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteProfile(null);
        }}
      >
        <GlassDialogContent>
          <GlassDialogTitle>
            删除装机方案「{confirmDeleteProfile?.name ?? lastDeleteProfileNameRef.current}」？
          </GlassDialogTitle>
          <GlassDialogDescription>
            删除后将移除该装机方案配置，不会删除仓库内的任何软件安装包。
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassButton
              type="button"
              size="lg"
              material="clear"
              onClick={() => setConfirmDeleteProfile(null)}
            >
              取消
            </GlassButton>
            <GlassButton
              type="button"
              size="lg"
              material="tinted"
              onClick={() => void executeDeleteProfile()}
              className="bg-[#FF3B30] text-white dark:bg-[#FF453A]"
            >
              删除方案
            </GlassButton>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      {/* Global Liquid Glass Toaster */}
      <GlassToaster
        side="bottom"
        align="end"
        title="通知"
        aria-label="通知提示"
        labels={{ less: "收起", clear: "清空" }}
      />
    </div>
  );
}
