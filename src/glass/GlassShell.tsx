import { useEffect, useMemo, useRef, useState } from "react";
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
import { GlassToaster } from "@/components/liquid-glass/glass-toast";
import {
  CreateCategoryModal,
  MoveCategoryModal,
  RenameModal,
} from "@/components/ActionModals";
import { AppUpdateDialog } from "@/components/AppUpdateDialog";
import { ContextMenu } from "@/components/ContextMenu";
import { DuplicatesView } from "@/components/DuplicatesView";
import { FloatingActionBar } from "@/components/FloatingActionBar";
import { PackageGrid } from "@/components/PackageGrid";
import { PackageList } from "@/components/PackageList";
import type { PackageActionHandlers } from "@/components/PackageMenuItems";
import { PackageOptionsSheet } from "@/components/PackageOptionsSheet";
import {
  AddToProfileModal,
  ProfileEditorModal,
} from "@/components/ProfileModal";
import { QueueDrawer } from "@/components/QueueDrawer";
import { SettingsSheet } from "@/components/SettingsSheet";
import { Sidebar } from "@/components/Sidebar";
import { TitleBar } from "@/components/TitleBar";
import { Toolbar } from "@/components/Toolbar";
import type { AppShellProps } from "@/shell-types";
import type { AppConfig, DeployProfile, NavTarget, PackageItem } from "@/types";

const EMPTY_CONFIG: AppConfig = {
  portableExtractRoot: "",
  defaultArchiveAction: "open",
  theme: "system",
  uiStyle: "glass",
  profiles: [],
  packageOverrides: {},
};

export function GlassShell(props: AppShellProps) {
  const {
    snapshot,
    loading,
    error,
    packageMap,
    uninstalledCount,
    uiStyle,
    resolvedTheme,
    onChangeUiStyle,
    onToggleTheme,
    nav,
    onSelectNav,
    search,
    onSearchChange,
    installedFilter,
    onInstalledFilterChange,
    sortKey,
    onSortKeyChange,
    viewMode,
    onViewModeChange,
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
    queueDrawerOpen,
    onSetQueueDrawerOpen,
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

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const lastSelectedRef = useRef<string | null>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);

  const [skipInstalledInProfile, setSkipInstalledInProfile] = useState(true);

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

  const [confirmTrashIds, setConfirmTrashIds] = useState<string[] | null>(null);
  const lastTrashIdsRef = useRef<string[]>([]);
  if (confirmTrashIds) lastTrashIdsRef.current = confirmTrashIds;

  const [confirmDeleteProfile, setConfirmDeleteProfile] =
    useState<DeployProfile | null>(null);
  const lastDeleteProfileNameRef = useRef("");
  if (confirmDeleteProfile) {
    lastDeleteProfileNameRef.current = confirmDeleteProfile.name;
  }

  const activeProfile = useMemo(() => {
    if (nav.type !== "profile" || !snapshot) return null;
    return snapshot.config.profiles.find((p) => p.id === nav.id) ?? null;
  }, [nav, snapshot]);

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
        a.displayName.localeCompare(b.displayName, "zh-CN", {
          sensitivity: "base",
        }),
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
    onSelectNav(next);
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

  const requestTrash = (ids: string[]) => {
    if (!ids.length) return;
    setConfirmTrashIds(ids);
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
    }
  };

  const executeDeleteProfile = async () => {
    if (!confirmDeleteProfile) return;
    const target = confirmDeleteProfile;
    setConfirmDeleteProfile(null);
    await onDeleteProfile(target);
    onSelectNav({ type: "all" });
  };

  const handleDeployProfile = (mode: "sequential" | "parallel") => {
    if (!activeProfile) return;
    const targetIds = visiblePackages
      .filter((p) => (skipInstalledInProfile ? !p.installed : true))
      .map((p) => p.id);
    if (targetIds.length === 0) {
      onNotify("方案内所有软件均已安装", "info");
      return;
    }
    void onStartQueue(targetIds, mode, true);
  };

  const viewTitle = useMemo(() => {
    if (nav.type === "all") return "全部软件";
    if (nav.type === "uninstalled") return "未安装";
    if (nav.type === "duplicates") return "重复检测";
    if (nav.type === "profile") return activeProfile?.name ?? "装机方案";
    return snapshot?.categories.find((c) => c.id === nav.id)?.name ?? nav.id;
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

  const trashTargetIds = confirmTrashIds ?? lastTrashIdsRef.current;
  const singleTrashPkg =
    trashTargetIds.length === 1 ? packageMap.get(trashTargetIds[0]) : undefined;

  const packageActionHandlers: PackageActionHandlers = {
    onLaunch: (pkg, admin) => void onLaunchPackage(pkg, admin),
    onExtract: (pkg) => void onExtractPackage(pkg),
    onOpenOptions: (pkg) => setOptionsPkg(pkg),
    onAddToProfile: (pkg) => setAddToProfileIds([pkg.id]),
    onMove: (pkg) => setMovePkg(pkg),
    onRename: (pkg) => setRenamePkg(pkg),
    onReveal: (pkg) => onRevealPackage(pkg),
    onTrash: (pkg) => requestTrash([pkg.id]),
  };

  return (
    <div className="app-ambient-bg flex h-screen flex-col overflow-hidden text-[var(--text-primary)]">
      <TitleBar
        repoPath={snapshot?.repoPath ?? null}
        onRevealRepo={onRevealRepo}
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
            onClick={() => void onPickInitialRepo()}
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
            hasUpdateBadge={hasUpdateBadge}
            onToggleTheme={onToggleTheme}
            onOpenSettings={() => onSettingsOpenChange(true)}
            onRefresh={() => void onRescan(false)}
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
              onSearchChange={onSearchChange}
              showInstalledSegment={
                nav.type === "all" || nav.type === "category"
              }
              installedFilter={installedFilter}
              onInstalledFilterChange={onInstalledFilterChange}
              sortKey={sortKey}
              onSortKeyChange={onSortKeyChange}
              viewMode={viewMode}
              onViewModeChange={onViewModeChange}
              showViewControls={
                nav.type !== "duplicates" && nav.type !== "profile"
              }
              queue={queue}
              onOpenQueue={() => onSetQueueDrawerOpen(true)}
            />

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
                  onRevealItem={onRevealPackage}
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
                  onReorder={(from, to) => {
                    if (activeProfile) {
                      void onReorderProfile(activeProfile.id, from, to);
                    }
                  }}
                  onRemoveFromProfile={
                    nav.type === "profile" && activeProfile
                      ? (id) => void onRemoveFromProfile(activeProfile.id, id)
                      : undefined
                  }
                  onToggleSelect={handleToggleSelect}
                  onQuickAction={(pkg) => void onQuickAction(pkg)}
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
                  onQuickAction={(pkg) => void onQuickAction(pkg)}
                  onContextMenu={(e, pkg) => {
                    e.preventDefault();
                    setContextMenu({ x: e.clientX, y: e.clientY, pkg });
                  }}
                  {...packageActionHandlers}
                />
              )}
            </div>
          </main>

          <AnimatePresence>
            {isDragOver && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[var(--accent)]/12 backdrop-blur-sm"
              >
                <GlassCard className="relative flex flex-col items-center gap-2.5 rounded-[24px]! px-10 py-8">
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

      <FloatingActionBar
        selectedCount={selectedIds.size}
        allSelected={allVisibleSelected}
        onStartSequential={() => {
          void onStartQueue(orderedSelectedIds, "sequential", true);
          setSelectedIds(new Set());
        }}
        onStartParallel={() => {
          void onStartQueue(orderedSelectedIds, "parallel", true);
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

      <QueueDrawer
        open={queueDrawerOpen}
        queue={queue}
        onClose={() => onSetQueueDrawerOpen(false)}
        onPause={onPauseQueue}
        onResume={onResumeQueue}
        onSkip={onSkipQueueItem}
        onCancel={onCancelQueue}
        onClear={() => void onClearQueue()}
      />

      <ContextMenu
        menu={contextMenu}
        onClose={() => setContextMenu(null)}
        {...packageActionHandlers}
      />

      <PackageOptionsSheet
        pkg={optionsPkg}
        initial={
          optionsPkg && snapshot
            ? snapshot.config.packageOverrides[optionsPkg.id]
            : undefined
        }
        defaultArchiveAction={snapshot?.config.defaultArchiveAction ?? "open"}
        portableExtractRoot={snapshot?.config.portableExtractRoot ?? ""}
        onClose={() => setOptionsPkg(null)}
        onSave={(pkgId, ov) => void onUpdatePackageOverride(pkgId, ov)}
      />

      <ProfileEditorModal
        target={editingProfile}
        onClose={() => setEditingProfile(null)}
        onSave={(name, icon) => {
          if (!editingProfile) return;
          void onSaveProfile(editingProfile, name, icon).then((newId) => {
            if (editingProfile === "new" && newId) {
              onSelectNav({ type: "profile", id: newId });
            }
          });
        }}
      />

      <AddToProfileModal
        profiles={snapshot?.config.profiles ?? []}
        packageIds={addToProfileIds}
        onClose={() => setAddToProfileIds(null)}
        onAddToExisting={(pid, ids) => void onAddToExistingProfile(pid, ids)}
        onCreateAndAdd={(name, ids) => void onCreateAndAddProfile(name, ids)}
      />

      <RenameModal
        pkg={renamePkg}
        onClose={() => setRenamePkg(null)}
        onConfirm={(targetPkg, newName) =>
          void onRenamePackage(targetPkg, newName)
        }
      />

      <MoveCategoryModal
        pkg={movePkg}
        categories={snapshot?.categories ?? []}
        onClose={() => setMovePkg(null)}
        onSelectCategory={(targetPkg, catId) =>
          void onMovePackage(targetPkg, catId)
        }
      />

      <CreateCategoryModal
        open={creatingCategory}
        onClose={() => setCreatingCategory(false)}
        onConfirm={(name) =>
          void onCreateCategory(name).then((id) => {
            if (id) onSelectNav({ type: "category", id });
          })
        }
      />

      <SettingsSheet
        open={settingsOpen && Boolean(snapshot)}
        repoPath={snapshot?.repoPath ?? ""}
        config={snapshot?.config ?? EMPTY_CONFIG}
        uiStyle={uiStyle}
        appPrefs={appPrefs}
        updateStatus={updateStatus}
        onClose={() => onSettingsOpenChange(false)}
        onSwitchRepo={(path) => {
          onSettingsOpenChange(false);
          void onSelectRepoPath(path);
        }}
        onUpdateConfig={(next) => void onUpdateConfig(next)}
        onChangeUiStyle={onChangeUiStyle}
        onSaveProxy={onSaveProxy}
        onSaveAutoCheck={onSaveAutoCheck}
        onCheckUpdate={async () => {
          const st = await onCheckUpdate(false);
          if (st && (st.phase === "available" || st.phase === "ready_to_install")) {
            onSettingsOpenChange(false);
            onUpdateDialogOpenChange(true);
          }
        }}
        onOpenUpdateDialog={() => {
          onSettingsOpenChange(false);
          onUpdateDialogOpenChange(true);
        }}
        onNotify={onNotify}
      />

      <AppUpdateDialog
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

      <GlassDialog
        alert
        open={Boolean(confirmDeleteProfile)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteProfile(null);
        }}
      >
        <GlassDialogContent>
          <GlassDialogTitle>
            删除装机方案「
            {confirmDeleteProfile?.name ?? lastDeleteProfileNameRef.current}」？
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
