import type {
  AppConfig,
  AppPrefs,
  AppUpdateStatus,
  DeployProfile,
  InstalledFilter,
  NavTarget,
  PackageItem,
  PackageOverride,
  ProxyConfig,
  QueueState,
  RepoSnapshot,
  SortKey,
  ThemeMode,
  UiStyle,
  ViewMode,
} from "./types";

export type NotifyTone = "info" | "success" | "error" | "warning";

export interface AppShellProps {
  // Core repository & telemetry state
  snapshot: RepoSnapshot | null;
  loading: boolean;
  error: string | null;
  packageMap: Map<string, PackageItem>;
  uninstalledCount: number;
  installedCount: number;
  totalSizeBytes: number;
  appVersion: string;

  // Theme & UI style
  uiStyle: UiStyle;
  resolvedTheme: "light" | "dark";
  onChangeUiStyle: (next: UiStyle) => void;
  onChangeTheme: (next: ThemeMode) => void;
  onToggleTheme: () => void;

  // Shared navigation & filtering state
  nav: NavTarget;
  onSelectNav: (next: NavTarget) => void;
  search: string;
  onSearchChange: (val: string) => void;
  installedFilter: InstalledFilter;
  onInstalledFilterChange: (val: InstalledFilter) => void;
  sortKey: SortKey;
  onSortKeyChange: (val: SortKey) => void;
  viewMode: ViewMode;
  onViewModeChange: (val: ViewMode) => void;

  // Native drag-and-drop state
  isDragOver: boolean;
  dropCategoryLabel: string;

  // Settings & update state
  settingsOpen: boolean;
  onSettingsOpenChange: (open: boolean) => void;
  appPrefs: AppPrefs;
  updateStatus: AppUpdateStatus | null;
  updateDialogOpen: boolean;
  onUpdateDialogOpenChange: (open: boolean) => void;
  hasUpdateBadge: boolean;

  // Queue state & actions
  queue: QueueState;
  queueDrawerOpen: boolean;
  onSetQueueDrawerOpen: (open: boolean) => void;
  onStartQueue: (
    packageIds: string[],
    mode: "sequential" | "parallel",
    useSilentArgs: boolean,
  ) => Promise<boolean>;
  onPauseQueue: () => void;
  onResumeQueue: () => void;
  onSkipQueueItem: () => void;
  onCancelQueue: () => void;
  onClearQueue: () => Promise<void>;

  // Repo & package actions
  onRescan: (silent?: boolean) => Promise<void>;
  onSelectRepoPath: (path: string) => Promise<void>;
  onPickInitialRepo: () => Promise<void>;
  onRevealRepo: () => void;
  onUpdateConfig: (next: AppConfig) => Promise<void>;
  onUpdatePackageOverride: (
    packageId: string,
    overrideCfg: PackageOverride | null,
  ) => Promise<void>;
  onQuickAction: (pkg: PackageItem) => Promise<void>;
  onLaunchPackage: (pkg: PackageItem, admin?: boolean) => Promise<void>;
  onExtractPackage: (pkg: PackageItem) => Promise<void>;
  onRenamePackage: (pkg: PackageItem, newName: string) => Promise<void>;
  onMovePackage: (pkg: PackageItem, targetCategoryId: string) => Promise<void>;
  onCreateCategory: (folderName: string) => Promise<string | null>;
  onRevealPackage: (pkg: PackageItem) => void;
  onTrashPackages: (ids: string[]) => Promise<boolean>;

  // Profile actions
  onSaveProfile: (
    editing: DeployProfile | "new",
    name: string,
    icon: string,
  ) => Promise<string | null>;
  onDeleteProfile: (profile: DeployProfile) => Promise<void>;
  onAddToExistingProfile: (profileId: string, ids: string[]) => Promise<void>;
  onCreateAndAddProfile: (name: string, ids: string[]) => Promise<void>;
  onReorderProfile: (
    profileId: string,
    fromIdx: number,
    toIdx: number,
  ) => Promise<void>;
  onRemoveFromProfile: (profileId: string, pkgId: string) => Promise<void>;

  // Proxy & update actions
  onSaveProxy: (proxyCfg: ProxyConfig) => Promise<void>;
  onSaveAutoCheck: (autoCheck: boolean) => Promise<void>;
  onCheckUpdate: (openOnFound?: boolean) => Promise<AppUpdateStatus | null>;
  onStartUpdateDownload: () => Promise<void>;
  onCancelUpdateDownload: () => Promise<void>;
  onApplyUpdate: () => Promise<void>;
  onSkipUpdateVersion: (version: string) => Promise<void>;
  onExportManualUpdate: () => Promise<void>;
  onRelaunchAdmin: () => Promise<void>;

  // Notifications
  onNotify: (text: string, tone?: NotifyTone) => void;
}
