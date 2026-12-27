import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getVersion } from "@tauri-apps/api/app";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import pkg from "../package.json";
import { GlassShell } from "./glass/GlassShell";
import { HeroShell } from "./hero/HeroShell";
import { useQueue } from "./hooks/useQueue";
import { useRepo } from "./hooks/useRepo";
import {
  normalizeUiStyle,
  readCachedThemeMode,
  readCachedUiStyle,
  useTheme,
} from "./hooks/useTheme";
import { notifyToast, setDocumentUiStyle } from "./lib/notify";
import { api, pickFolder } from "./lib/tauri";
import type { AppShellProps, NotifyTone } from "./shell-types";
import type {
  AppConfig,
  AppPrefs,
  AppUpdateStatus,
  DeployProfile,
  InstalledFilter,
  NavTarget,
  PackageItem,
  ProxyConfig,
  SortKey,
  ThemeMode,
  UiStyle,
  ViewMode,
} from "./types";

export default function App() {
  const notify = useCallback((text: string, tone: NotifyTone = "info") => {
    notifyToast(text, tone);
  }, []);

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

  const [appVersion, setAppVersion] = useState<string>(pkg.version);
  const [cachedTheme] = useState(readCachedThemeMode);
  const [uiStyle, setUiStyle] = useState<UiStyle>(readCachedUiStyle);
  const lastConfigStyleRef = useRef<UiStyle | null>(null);

  const themeMode = snapshot?.config.theme ?? cachedTheme;
  const resolvedTheme = useTheme(themeMode);

  useLayoutEffect(() => {
    setDocumentUiStyle(uiStyle);
  }, [uiStyle]);

  useEffect(() => {
    if (!snapshot?.config.uiStyle) return;
    const fromCfg = normalizeUiStyle(snapshot.config.uiStyle);
    if (lastConfigStyleRef.current !== fromCfg) {
      lastConfigStyleRef.current = fromCfg;
      setUiStyle(fromCfg);
    }
  }, [snapshot?.config.uiStyle]);

  const [nav, setNav] = useState<NavTarget>({ type: "all" });
  const [search, setSearch] = useState("");
  const [installedFilter, setInstalledFilter] =
    useState<InstalledFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [isDragOver, setIsDragOver] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [appPrefs, setAppPrefs] = useState<AppPrefs>({
    proxy: { mode: "system", url: "" },
    update: { autoCheck: true, skippedVersion: "", lastCheckedAt: 0 },
  });
  const [updateStatus, setUpdateStatus] = useState<AppUpdateStatus | null>(
    null,
  );
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);

  useEffect(() => {
    void getVersion().then(setAppVersion).catch(() => {});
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

  // Suppress WebView2 native context menu outside text inputs
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
    };
    window.addEventListener("contextmenu", onContextMenu);
    return () => window.removeEventListener("contextmenu", onContextMenu);
  }, []);

  const packageMap = useMemo(() => {
    const map = new Map<string, PackageItem>();
    for (const p of snapshot?.packages ?? []) {
      map.set(p.id, p);
    }
    return map;
  }, [snapshot]);

  const installedCount = useMemo(
    () => (snapshot?.packages ?? []).filter((p) => p.installed).length,
    [snapshot],
  );

  const uninstalledCount = useMemo(
    () => (snapshot?.packages.length ?? 0) - installedCount,
    [snapshot, installedCount],
  );

  const totalSizeBytes = useMemo(
    () => (snapshot?.packages ?? []).reduce((sum, p) => sum + p.sizeBytes, 0),
    [snapshot],
  );

  const dropCategoryId = useMemo(() => {
    if (nav.type === "category") return nav.id;
    const other = snapshot?.categories.find((c) => c.name.includes("其他"));
    return other?.id ?? snapshot?.categories[0]?.id ?? "";
  }, [nav, snapshot]);

  const dropCategoryLabel = useMemo(() => {
    const found = snapshot?.categories.find((c) => c.id === dropCategoryId);
    return found?.name ?? "仓库根目录";
  }, [snapshot, dropCategoryId]);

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
              notify(
                `已导入 ${imported.length} 个文件至「${dropCategoryLabel}」`,
                "success",
              );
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

  const handleChangeUiStyle = useCallback(
    (next: UiStyle) => {
      if (next === uiStyle) return;
      lastConfigStyleRef.current = next;
      setDocumentUiStyle(next);
      setUiStyle(next);
      queueCtrl.setDrawerOpen(false);
      if (snapshot) {
        void updateConfig({ ...snapshot.config, uiStyle: next });
      }
      // Keep settings open/focused across switch so user can compare or switch back in one click
      setSettingsOpen(true);
      window.setTimeout(() => {
        notify(
          next === "heroui"
            ? "已切换为 HeroUI 精密控制台"
            : "已切换为液态玻璃（经典版）",
          "success",
        );
      }, 60);
    },
    [uiStyle, snapshot, updateConfig, queueCtrl, notify],
  );

  const handleChangeTheme = useCallback(
    (next: ThemeMode) => {
      if (!snapshot) return;
      void updateConfig({ ...snapshot.config, theme: next });
    },
    [snapshot, updateConfig],
  );

  const handleToggleTheme = useCallback(() => {
    if (!snapshot) return;
    const next: ThemeMode = resolvedTheme === "dark" ? "light" : "dark";
    void updateConfig({ ...snapshot.config, theme: next });
  }, [snapshot, resolvedTheme, updateConfig]);

  const handleExtractPackage = useCallback(
    async (pkgItem: PackageItem) => {
      try {
        notify(`正在解压 ${pkgItem.displayName}...`, "info");
        const dest = await api.extractPackage(pkgItem.id, null);
        notify(`已解压至 ${dest}`, "success");
      } catch (e) {
        notify(String(e), "error");
      }
    },
    [notify],
  );

  const handleQuickAction = useCallback(
    async (pkgItem: PackageItem) => {
      if (!snapshot) return;
      if (pkgItem.kind === "archive") {
        const ov = snapshot.config.packageOverrides[pkgItem.id];
        const action = ov?.archiveAction ?? snapshot.config.defaultArchiveAction;
        if (action === "extract") {
          await handleExtractPackage(pkgItem);
          return;
        }
      }
      try {
        await api.launchPackage(pkgItem.id, null, true);
        notify(`已启动 ${pkgItem.displayName}`, "success");
      } catch (e) {
        notify(String(e), "error");
      }
    },
    [snapshot, handleExtractPackage, notify],
  );

  const handleLaunchPackage = useCallback(
    async (pkgItem: PackageItem, admin = false) => {
      try {
        await api.launchPackage(pkgItem.id, admin ? true : null, true);
        notify(`已启动 ${pkgItem.displayName}`, "success");
      } catch (e) {
        notify(String(e), "error");
      }
    },
    [notify],
  );

  const handleRenamePackage = useCallback(
    async (pkgItem: PackageItem, newName: string) => {
      try {
        await api.renamePackage(pkgItem.id, newName);
        notify("已重命名", "success");
        await rescan();
      } catch (e) {
        notify(String(e), "error");
      }
    },
    [notify, rescan],
  );

  const handleMovePackage = useCallback(
    async (pkgItem: PackageItem, targetCategoryId: string) => {
      try {
        await api.movePackage(pkgItem.id, targetCategoryId);
        notify("已移动分类", "success");
        await rescan();
      } catch (e) {
        notify(String(e), "error");
      }
    },
    [notify, rescan],
  );

  const handleCreateCategory = useCallback(
    async (folderName: string) => {
      try {
        const id = await api.createCategory(folderName);
        notify(`已创建分类「${id}」`, "success");
        await rescan();
        return id;
      } catch (e) {
        notify(String(e), "error");
        return null;
      }
    },
    [notify, rescan],
  );

  const handleTrashPackages = useCallback(
    async (ids: string[]) => {
      if (!ids.length) return false;
      try {
        const count = await api.trashPackages(ids);
        notify(`已将 ${count} 个文件移入回收站`, "success");
        await rescan();
        return true;
      } catch (e) {
        notify(String(e), "error");
        return false;
      }
    },
    [notify, rescan],
  );

  const handleSaveProfile = useCallback(
    async (editing: DeployProfile | "new", name: string, icon: string) => {
      if (!snapshot) return null;
      const profiles = [...snapshot.config.profiles];
      if (editing === "new") {
        const id = `profile-${Date.now()}`;
        profiles.push({ id, name, icon, items: [] });
        await updateProfiles(profiles);
        notify(`已创建方案「${name}」`, "success");
        return id;
      }
      const updated = profiles.map((p) =>
        p.id === editing.id ? { ...p, name, icon } : p,
      );
      await updateProfiles(updated);
      notify("方案已更新", "success");
      return editing.id;
    },
    [snapshot, updateProfiles, notify],
  );

  const handleDeleteProfile = useCallback(
    async (profile: DeployProfile) => {
      if (!snapshot) return;
      const updated = snapshot.config.profiles.filter(
        (p) => p.id !== profile.id,
      );
      await updateProfiles(updated);
      notify(`已删除方案「${profile.name}」`, "info");
    },
    [snapshot, updateProfiles, notify],
  );

  const handleAddToExistingProfile = useCallback(
    async (profileId: string, ids: string[]) => {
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
      notify("已加入方案", "success");
    },
    [snapshot, updateProfiles, notify],
  );

  const handleCreateAndAddProfile = useCallback(
    async (name: string, ids: string[]) => {
      if (!snapshot) return;
      const id = `profile-${Date.now()}`;
      const updated = [
        ...snapshot.config.profiles,
        { id, name, icon: "sparkles", items: ids },
      ];
      await updateProfiles(updated);
      notify(`已新建方案「${name}」并加入 ${ids.length} 项`, "success");
    },
    [snapshot, updateProfiles, notify],
  );

  const handleReorderProfile = useCallback(
    async (profileId: string, fromIdx: number, toIdx: number) => {
      if (!snapshot) return;
      const target = snapshot.config.profiles.find((p) => p.id === profileId);
      if (!target) return;
      const items = [...target.items];
      const [moved] = items.splice(fromIdx, 1);
      items.splice(toIdx, 0, moved);
      const updated = snapshot.config.profiles.map((p) =>
        p.id === profileId ? { ...p, items } : p,
      );
      await updateProfiles(updated);
    },
    [snapshot, updateProfiles],
  );

  const handleRemoveFromProfile = useCallback(
    async (profileId: string, pkgId: string) => {
      if (!snapshot) return;
      const updated = snapshot.config.profiles.map((p) =>
        p.id === profileId
          ? { ...p, items: p.items.filter((i) => i !== pkgId) }
          : p,
      );
      await updateProfiles(updated);
    },
    [snapshot, updateProfiles],
  );

  const handleCheckUpdate = useCallback(
    async (openOnFound = true) => {
      try {
        const st = await api.checkAppUpdate();
        setUpdateStatus(st);
        if (
          openOnFound &&
          (st.phase === "available" || st.phase === "ready_to_install")
        ) {
          setUpdateDialogOpen(true);
        } else if (st.phase === "up_to_date") {
          notify(`当前已是最新版本 V${st.currentVersion}`, "info");
        } else if (st.phase === "error") {
          notify(st.error ?? "检查更新失败", "error");
        }
        return st;
      } catch (e) {
        notify(String(e), "error");
        return null;
      }
    },
    [notify],
  );

  const hasUpdateBadge = Boolean(
    updateStatus?.latestWindows &&
      (!updateStatus.skipped || updateStatus.phase === "ready_to_install"),
  );

  const shellProps: AppShellProps = {
    snapshot,
    loading,
    error,
    packageMap,
    uninstalledCount,
    installedCount,
    totalSizeBytes,
    appVersion,

    uiStyle,
    resolvedTheme,
    onChangeUiStyle: handleChangeUiStyle,
    onChangeTheme: handleChangeTheme,
    onToggleTheme: handleToggleTheme,

    nav,
    onSelectNav: setNav,
    search,
    onSearchChange: setSearch,
    installedFilter,
    onInstalledFilterChange: setInstalledFilter,
    sortKey,
    onSortKeyChange: setSortKey,
    viewMode,
    onViewModeChange: setViewMode,

    isDragOver,
    dropCategoryLabel,

    settingsOpen,
    onSettingsOpenChange: setSettingsOpen,
    appPrefs,
    updateStatus,
    updateDialogOpen,
    onUpdateDialogOpenChange: setUpdateDialogOpen,
    hasUpdateBadge,

    queue: queueCtrl.queue,
    queueDrawerOpen: queueCtrl.drawerOpen,
    onSetQueueDrawerOpen: queueCtrl.setDrawerOpen,
    onStartQueue: async (ids, mode, useSilent) => {
      if (ids.length === 0) return false;
      await queueCtrl.start(ids, mode, useSilent);
      return true;
    },
    onPauseQueue: queueCtrl.pause,
    onResumeQueue: queueCtrl.resume,
    onSkipQueueItem: queueCtrl.skip,
    onCancelQueue: queueCtrl.cancel,
    onClearQueue: queueCtrl.clear,

    onRescan: async (silent = false) => {
      await rescan();
      if (!silent) notify("已刷新仓库与已装状态", "success");
    },
    onSelectRepoPath: selectRepoPath,
    onPickInitialRepo: async () => {
      const picked = await pickFolder("选择软件仓库根目录");
      if (picked) await selectRepoPath(picked);
    },
    onRevealRepo: () => {
      if (snapshot) void api.revealInExplorer(snapshot.repoPath);
    },
    onUpdateConfig: (next: AppConfig) => updateConfig(next),
    onUpdatePackageOverride: updatePackageOverride,
    onQuickAction: handleQuickAction,
    onLaunchPackage: handleLaunchPackage,
    onExtractPackage: handleExtractPackage,
    onRenamePackage: handleRenamePackage,
    onMovePackage: handleMovePackage,
    onCreateCategory: handleCreateCategory,
    onRevealPackage: (pkgItem) => void api.revealInExplorer(pkgItem.fullPath),
    onTrashPackages: handleTrashPackages,

    onSaveProfile: handleSaveProfile,
    onDeleteProfile: handleDeleteProfile,
    onAddToExistingProfile: handleAddToExistingProfile,
    onCreateAndAddProfile: handleCreateAndAddProfile,
    onReorderProfile: handleReorderProfile,
    onRemoveFromProfile: handleRemoveFromProfile,

    onSaveProxy: async (proxyCfg: ProxyConfig) => {
      const next = await api.saveProxyConfig(proxyCfg);
      setAppPrefs(next);
    },
    onSaveAutoCheck: async (autoCheck: boolean) => {
      const next = await api.saveUpdateSettings(autoCheck);
      setAppPrefs(next);
    },
    onCheckUpdate: handleCheckUpdate,
    onStartUpdateDownload: async () => {
      try {
        await api.startAppUpdateDownload();
      } catch (e) {
        notify(String(e), "error");
      }
    },
    onCancelUpdateDownload: async () => {
      try {
        const st = await api.cancelAppUpdate();
        setUpdateStatus(st);
      } catch (e) {
        notify(String(e), "error");
      }
    },
    onApplyUpdate: async () => {
      try {
        await api.applyAppUpdate();
      } catch (e) {
        notify(String(e), "error");
      }
    },
    onSkipUpdateVersion: async (version: string) => {
      try {
        const st = await api.skipAppUpdateVersion(version);
        setUpdateStatus(st);
        notify(`已跳过 V${version}`, "info");
      } catch (e) {
        notify(String(e), "error");
      }
    },
    onExportManualUpdate: async () => {
      try {
        const dest = await api.exportStagedWindowsUpdate();
        notify(`已导出至 ${dest}`, "success");
      } catch (e) {
        notify(String(e), "error");
      }
    },
    onRelaunchAdmin: async () => {
      try {
        await api.relaunchAsAdmin();
      } catch (e) {
        notify(String(e), "error");
      }
    },

    onNotify: notify,
  };

  return uiStyle === "glass" ? (
    <GlassShell {...shellProps} />
  ) : (
    <HeroShell {...shellProps} />
  );
}
