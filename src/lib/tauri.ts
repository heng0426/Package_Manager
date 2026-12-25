import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { open } from "@tauri-apps/plugin-dialog";
import type {
  AppConfig,
  AppPrefs,
  AppUpdateStatus,
  DeployProfile,
  PackageOverride,
  ProxyConfig,
  QueueState,
  RepoSnapshot,
} from "../types";

export function iconUrl(iconKey: string): string {
  return `http://pkgicon.localhost/${iconKey}.png`;
}

export async function pickFolder(title: string, defaultPath?: string): Promise<string | null> {
  const selected = await open({
    directory: true,
    multiple: false,
    title,
    defaultPath,
  });
  return typeof selected === "string" ? selected : null;
}

export const api = {
  initRepo: () => invoke<RepoSnapshot | null>("init_repo"),
  setRepoPath: (path: string) => invoke<RepoSnapshot>("set_repo_path", { path }),
  rescanRepo: () => invoke<RepoSnapshot>("rescan_repo"),

  saveAppConfig: (config: AppConfig) => invoke<void>("save_app_config", { config }),
  saveProfiles: (profiles: DeployProfile[]) =>
    invoke<AppConfig>("save_profiles", { profiles }),
  savePackageOverride: (packageId: string, overrideCfg: PackageOverride | null) =>
    invoke<AppConfig>("save_package_override", { packageId, overrideCfg }),

  startQueue: (
    packageIds: string[],
    mode: "sequential" | "parallel",
    useSilentArgs: boolean,
  ) => invoke<QueueState>("start_queue", { packageIds, mode, useSilentArgs }),
  getQueueState: () => invoke<QueueState>("get_queue_state"),
  pauseQueue: () => invoke<void>("pause_queue"),
  resumeQueue: () => invoke<void>("resume_queue"),
  skipQueueItem: () => invoke<void>("skip_queue_item"),
  cancelQueue: () => invoke<void>("cancel_queue"),
  clearQueue: () => invoke<void>("clear_queue"),

  launchPackage: (
    packageId: string,
    runAsAdmin?: boolean | null,
    useSilentArgs = true,
  ) => invoke<string>("launch_package", { packageId, runAsAdmin: runAsAdmin ?? null, useSilentArgs }),
  extractPackage: (packageId: string, customDestRoot?: string | null) =>
    invoke<string>("extract_package", { packageId, customDestRoot: customDestRoot ?? null }),

  importFiles: (sourcePaths: string[], targetCategoryId: string) =>
    invoke<string[]>("import_files", { sourcePaths, targetCategoryId }),
  movePackage: (packageId: string, targetCategoryId: string) =>
    invoke<string>("move_package", { packageId, targetCategoryId }),
  renamePackage: (packageId: string, newName: string) =>
    invoke<string>("rename_package", { packageId, newName }),
  trashPackages: (packageIds: string[]) =>
    invoke<number>("trash_packages", { packageIds }),
  createCategory: (folderName: string) =>
    invoke<string>("create_category", { folderName }),
  revealInExplorer: (fullPath: string) =>
    invoke<void>("reveal_in_explorer", { fullPath }),

  onRepoChanged: (cb: () => void): Promise<UnlistenFn> => listen("repo-changed", cb),
  onQueueUpdate: (cb: (state: QueueState) => void): Promise<UnlistenFn> =>
    listen<QueueState>("queue-update", (e) => cb(e.payload)),
  onQueueItemFinished: (cb: (pkgId: string) => void): Promise<UnlistenFn> =>
    listen<string>("queue-item-finished", (e) => cb(e.payload)),
  onQueueCompleted: (cb: () => void): Promise<UnlistenFn> => listen("queue-completed", cb),

  detectSystemProxy: () => invoke<string | null>("detect_system_proxy"),
  getAppPrefs: () => invoke<AppPrefs>("get_app_prefs"),
  saveProxyConfig: (proxyConfig: ProxyConfig) =>
    invoke<AppPrefs>("save_proxy_config", { proxyConfig }),
  saveUpdateSettings: (autoCheck: boolean) =>
    invoke<AppPrefs>("save_update_settings", { autoCheck }),
  getAppUpdateState: () => invoke<AppUpdateStatus>("get_app_update_state"),
  consumePostUpdateNotice: () => invoke<string | null>("consume_post_update_notice"),
  checkAppUpdate: () => invoke<AppUpdateStatus>("check_app_update"),
  startAppUpdateDownload: () => invoke<void>("start_app_update_download"),
  cancelAppUpdate: () => invoke<AppUpdateStatus>("cancel_app_update"),
  applyAppUpdate: () => invoke<void>("apply_app_update"),
  skipAppUpdateVersion: (version: string) =>
    invoke<AppUpdateStatus>("skip_app_update_version", { version }),
  exportStagedWindowsUpdate: () => invoke<string>("export_staged_windows_update"),
  relaunchAsAdmin: () => invoke<void>("relaunch_as_admin"),
  onAppUpdateState: (cb: (status: AppUpdateStatus) => void): Promise<UnlistenFn> =>
    listen<AppUpdateStatus>("app-update-state", (e) => cb(e.payload)),
};
