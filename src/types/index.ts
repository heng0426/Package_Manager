export type PackageKind = "installer" | "archive" | "registry";
export type ArchiveAction = "open" | "extract";
export type ThemeMode = "system" | "light" | "dark";
export type UiStyle = "heroui" | "glass";
export type ViewMode = "grid" | "list";
export type SortKey = "name" | "size" | "modified";
export type InstalledFilter = "all" | "uninstalled" | "installed";

export interface PackageItem {
  id: string;
  fileName: string;
  displayName: string;
  version: string | null;
  arch: string | null;
  isPortable: boolean;
  categoryId: string;
  categoryName: string;
  extension: string;
  kind: PackageKind;
  sizeBytes: number;
  modifiedAt: number;
  fullPath: string;
  canonicalKey: string;
  iconKey: string;
  installed: boolean;
  installedVersion: string | null;
  installedDisplayName: string | null;
}

export interface CategoryInfo {
  id: string;
  name: string;
  sortOrder: number;
  count: number;
}

export interface DuplicateGroup {
  key: string;
  displayName: string;
  itemIds: string[];
}

export interface DeployProfile {
  id: string;
  name: string;
  icon: string;
  items: string[];
}

export interface PackageOverride {
  silentArgs: string | null;
  runAsAdmin: boolean;
  archiveAction: ArchiveAction | null;
  extractSubdir: string | null;
}

export interface AppConfig {
  portableExtractRoot: string;
  defaultArchiveAction: ArchiveAction;
  theme: ThemeMode;
  uiStyle?: UiStyle;
  profiles: DeployProfile[];
  packageOverrides: Record<string, PackageOverride>;
}

export interface RepoSnapshot {
  repoPath: string;
  categories: CategoryInfo[];
  packages: PackageItem[];
  duplicates: DuplicateGroup[];
  config: AppConfig;
  scannedAt: number;
}

export type QueueItemStatus =
  | "pending"
  | "running"
  | "completed"
  | "skipped"
  | "failed";

export interface QueueItem {
  packageId: string;
  displayName: string;
  fileName: string;
  kind: PackageKind;
  status: QueueItemStatus;
  message: string | null;
  startedAt: number | null;
  finishedAt: number | null;
}

export interface QueueState {
  mode: "sequential" | "parallel";
  isRunning: boolean;
  isPaused: boolean;
  currentIndex: number | null;
  items: QueueItem[];
}

export type NavTarget =
  | { type: "all" }
  | { type: "uninstalled" }
  | { type: "duplicates" }
  | { type: "category"; id: string }
  | { type: "profile"; id: string };

export type ProxyMode = "system" | "custom" | "direct";

export interface ProxyConfig {
  mode: ProxyMode;
  url: string;
}

export interface UpdateConfig {
  autoCheck: boolean;
  skippedVersion: string;
  lastCheckedAt: number;
}

export interface AppPrefs {
  proxy: ProxyConfig;
  update: UpdateConfig;
}

export type AppUpdatePhase =
  | "idle"
  | "checking"
  | "up_to_date"
  | "available"
  | "downloading"
  | "verifying"
  | "ready_to_install"
  | "installing"
  | "error";

export interface WindowsUpdateInfo {
  version: string;
  fileName: string;
  sha256: string;
  sizeBytes: number;
}

export interface AppUpdateStatus {
  phase: AppUpdatePhase;
  currentVersion: string;
  latestWindows: WindowsUpdateInfo | null;
  changelog: string[];
  publishedAt: string | null;
  downloadedBytes: number;
  totalBytes: number;
  speedBps: number;
  percent: number;
  stagedReady: boolean;
  canSelfReplace: boolean;
  selfReplaceBlockReason: string | null;
  lastCheckedAt: number;
  error: string | null;
  skipped: boolean;
  postUpdateNotice: string | null;
}
