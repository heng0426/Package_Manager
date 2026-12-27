import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import {
  Ban,
  Download,
  FolderOpen,
  Globe,
  Layers,
  Monitor,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from "lucide-react";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import pkg from "../../package.json";
import { api, pickFolder } from "../lib/tauri";
import type {
  AppConfig,
  AppPrefs,
  AppUpdateStatus,
  ArchiveAction,
  ProxyConfig,
  ProxyMode,
  ThemeMode,
  UiStyle,
} from "../types";

interface SettingsSheetProps {
  open: boolean;
  repoPath: string;
  config: AppConfig;
  uiStyle: UiStyle;
  appPrefs: AppPrefs;
  updateStatus: AppUpdateStatus | null;
  onClose: () => void;
  onSwitchRepo: (path: string) => void;
  onUpdateConfig: (next: AppConfig) => void;
  onChangeUiStyle: (next: UiStyle) => void;
  onSaveProxy: (proxy: ProxyConfig) => Promise<void>;
  onSaveAutoCheck: (autoCheck: boolean) => Promise<void>;
  onCheckUpdate: () => Promise<void>;
  onOpenUpdateDialog: () => void;
  onNotify: (text: string, tone?: "info" | "success" | "error") => void;
}

export function SettingsSheet({
  open,
  repoPath,
  config,
  uiStyle,
  appPrefs,
  updateStatus,
  onClose,
  onSwitchRepo,
  onUpdateConfig,
  onChangeUiStyle,
  onSaveProxy,
  onSaveAutoCheck,
  onCheckUpdate,
  onOpenUpdateDialog,
  onNotify,
}: SettingsSheetProps) {
  const [appVersion, setAppVersion] = useState<string>(pkg.version);
  const [proxyMode, setProxyMode] = useState<ProxyMode>(appPrefs.proxy.mode);
  const [proxyUrl, setProxyUrl] = useState<string>(appPrefs.proxy.url);
  const [detectedProxy, setDetectedProxy] = useState<string | null>(null);
  const [scanningProxy, setScanningProxy] = useState(false);

  useEffect(() => {
    void getVersion().then(setAppVersion).catch(() => {});
  }, []);

  useEffect(() => {
    setProxyMode(appPrefs.proxy.mode);
    setProxyUrl(appPrefs.proxy.url);
  }, [appPrefs.proxy.mode, appPrefs.proxy.url]);

  const scanSystemProxy = async (notify = false) => {
    setScanningProxy(true);
    try {
      const found = await api.detectSystemProxy();
      setDetectedProxy(found);
      if (notify) {
        if (found) onNotify(`已检测到系统代理：${found}`, "success");
        else onNotify("未检测到系统代理（将直连）", "info");
      }
      return found;
    } catch {
      setDetectedProxy(null);
      return null;
    } finally {
      setScanningProxy(false);
    }
  };

  useEffect(() => {
    if (open) void scanSystemProxy(false);
  }, [open]);

  const commitProxy = async (mode: ProxyMode, url: string, notify = false) => {
    if (mode === "custom" && !url.trim()) {
      onNotify("请输入代理地址，或切换为系统代理 / 直连", "error");
      return;
    }
    try {
      await onSaveProxy({ mode, url: url.trim() });
      if (notify) onNotify("网络代理已保存", "success");
    } catch (e) {
      onNotify(String(e), "error");
    }
  };

  const handlePickRepo = async () => {
    const picked = await pickFolder("选择软件仓库根目录", repoPath);
    if (picked) onSwitchRepo(picked);
  };

  const handlePickPortable = async () => {
    const picked = await pickFolder(
      "选择便携软件默认解压根目录",
      config.portableExtractRoot,
    );
    if (picked) {
      onUpdateConfig({ ...config, portableExtractRoot: picked });
    }
  };

  return (
    <GlassDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <GlassDialogContent className="w-[min(31rem,calc(100%-2rem))]!">
        <GlassDialogTitle>设置</GlassDialogTitle>
        <GlassDialogDescription>
          管理软件仓库目录、便携解压路径与外观主题偏好。
        </GlassDialogDescription>

        <div className="-mx-[22px] mt-4 min-h-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-[22px] pt-1 pb-2">
          {/* UI Style Switcher */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
              界面风格（一键切换）
            </label>
            <GlassTabs<UiStyle>
              aria-label="界面风格"
              size="sm"
              value={uiStyle}
              onValueChange={onChangeUiStyle}
              highlightClassName="bg-white dark:bg-[#232A38]"
              options={[
                { value: "heroui", label: "HeroUI 控制台", icon: <Sparkles /> },
                { value: "glass", label: "液态玻璃（经典版）", icon: <Layers /> },
              ]}
            />
          </div>

          {/* Repo Path */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
              软件仓库目录
            </label>
            <div className="flex items-center gap-2">
              <div
                title={repoPath}
                className="flex h-8 min-w-0 flex-1 items-center truncate rounded-full bg-black/5 px-3.5 text-[12.5px] dark:bg-white/8"
              >
                <span className="truncate">{repoPath}</span>
              </div>
              <GlassButton
                size="sm"
                material="clear"
                onClick={() => void handlePickRepo()}
                icon={<FolderOpen />}
                iconPosition="start"
                className="px-3!"
              >
                更换
              </GlassButton>
            </div>
          </div>

          {/* Portable Extract Root */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
              便携压缩包默认解压目录
            </label>
            <div className="flex items-center gap-2">
              <GlassInput
                size="sm"
                value={config.portableExtractRoot}
                onValueChange={(val) =>
                  onUpdateConfig({ ...config, portableExtractRoot: val })
                }
                clearLabel="清空路径"
                aria-label="便携压缩包默认解压目录"
                className="min-w-0 flex-1"
              />
              <GlassButton
                size="sm"
                material="clear"
                onClick={() => void handlePickPortable()}
                icon={<FolderOpen />}
                iconPosition="start"
                className="px-3!"
              >
                选择
              </GlassButton>
            </div>
          </div>

          {/* Default Archive Action */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
              压缩包默认操作
            </label>
            <GlassTabs<ArchiveAction>
              aria-label="压缩包默认操作"
              size="sm"
              value={config.defaultArchiveAction}
              onValueChange={(key) =>
                onUpdateConfig({ ...config, defaultArchiveAction: key })
              }
              highlightClassName="bg-white dark:bg-[#232A38]"
              options={[
                { value: "open", label: "系统默认打开" },
                { value: "extract", label: "解压到便携目录" },
              ]}
            />
          </div>

          {/* Theme */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
              外观主题
            </label>
            <GlassTabs<ThemeMode>
              aria-label="外观主题"
              size="sm"
              value={config.theme}
              onValueChange={(key) =>
                onUpdateConfig({ ...config, theme: key })
              }
              highlightClassName="bg-white dark:bg-[#232A38]"
              options={[
                { value: "system", label: "跟随系统", icon: <Monitor /> },
                { value: "light", label: "浅色", icon: <Sun /> },
                { value: "dark", label: "深色", icon: <Moon /> },
              ]}
            />
          </div>

          {/* Network Proxy */}
          <div className="space-y-2 border-t border-current/10 pt-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[12px] font-semibold opacity-70">
                网络代理（用于检查与下载更新）
              </label>
              <GlassTabs<ProxyMode>
                aria-label="网络代理模式"
                size="sm"
                value={proxyMode}
                onValueChange={(next) => {
                  setProxyMode(next);
                  if (next === "custom") {
                    const seed = proxyUrl.trim() || detectedProxy || "";
                    setProxyUrl(seed);
                    if (seed) void commitProxy("custom", seed, false);
                  } else {
                    void commitProxy(next, proxyUrl, false);
                    if (next === "system") void scanSystemProxy(false);
                  }
                }}
                highlightClassName="bg-white dark:bg-[#232A38]"
                options={[
                  { value: "system", label: "系统代理", icon: <Globe /> },
                  { value: "custom", label: "自定义", icon: <SlidersHorizontal /> },
                  { value: "direct", label: "直连", icon: <Ban /> },
                ]}
              />
            </div>

            {proxyMode !== "direct" && (
              <div className="flex items-center gap-2">
                <GlassInput
                  size="sm"
                  clearable={false}
                  value={proxyMode === "system" ? (detectedProxy ?? "") : proxyUrl}
                  onValueChange={(val) => {
                    if (proxyMode === "system") setProxyMode("custom");
                    setProxyUrl(val);
                  }}
                  onBlur={() => {
                    if (proxyMode === "custom" && proxyUrl.trim()) {
                      void commitProxy("custom", proxyUrl, false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && proxyMode === "custom") {
                      void commitProxy("custom", proxyUrl, true);
                    }
                  }}
                  placeholder={
                    proxyMode === "system"
                      ? "未检测到系统代理（可直接输入覆盖）"
                      : "http://127.0.0.1:7897 或 socks5://127.0.0.1:7897"
                  }
                  aria-label="网络代理地址"
                  className="min-w-0 flex-1 font-mono"
                />
                {proxyMode === "custom" && (
                  <GlassButton
                    size="sm"
                    material="tinted"
                    onClick={() => void commitProxy("custom", proxyUrl, true)}
                    className="shrink-0 bg-[#007AFF] px-3! text-white dark:bg-[#0A84FF]"
                  >
                    保存
                  </GlassButton>
                )}
                <GlassButton
                  size="sm"
                  material="clear"
                  disabled={scanningProxy}
                  onClick={async () => {
                    const found = await scanSystemProxy(true);
                    if (found && proxyMode === "custom" && !proxyUrl.trim()) {
                      setProxyUrl(found);
                    }
                  }}
                  icon={<RefreshCw className={scanningProxy ? "animate-spin" : ""} />}
                  iconPosition="start"
                  className="shrink-0 px-3!"
                >
                  扫描
                </GlassButton>
              </div>
            )}
          </div>

          {/* Software Update */}
          <div className="space-y-2.5 border-t border-current/10 pt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="font-semibold">Package Manager</span>
                <span className="tabular-nums font-mono opacity-65">V{appVersion}</span>
                {updateStatus?.latestWindows ? (
                  <button
                    type="button"
                    onClick={onOpenUpdateDialog}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#007AFF]/14 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#007AFF] dark:bg-[#0A84FF]/20 dark:text-[#60A5FA]"
                  >
                    {updateStatus.phase === "downloading"
                      ? `下载中 ${updateStatus.percent}%`
                      : updateStatus.phase === "ready_to_install"
                        ? `待重启 V${updateStatus.latestWindows.version}`
                        : `新版 V${updateStatus.latestWindows.version}`}
                  </button>
                ) : updateStatus?.phase === "up_to_date" && !updateStatus.error ? (
                  <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    已是最新
                  </span>
                ) : null}
              </div>

              {updateStatus?.latestWindows &&
              (!updateStatus.skipped ||
                updateStatus.phase === "downloading" ||
                updateStatus.phase === "verifying" ||
                updateStatus.phase === "ready_to_install") ? (
                <GlassButton
                  size="sm"
                  material="tinted"
                  onClick={onOpenUpdateDialog}
                  icon={<Download />}
                  iconPosition="start"
                  className="bg-[#007AFF] px-3! text-white dark:bg-[#0A84FF]"
                >
                  {updateStatus.phase === "ready_to_install"
                    ? "重启并更新"
                    : `升级 V${updateStatus.latestWindows.version}`}
                </GlassButton>
              ) : (
                <GlassButton
                  size="sm"
                  material="clear"
                  disabled={updateStatus?.phase === "checking"}
                  onClick={() => void onCheckUpdate()}
                  icon={
                    <RefreshCw
                      className={updateStatus?.phase === "checking" ? "animate-spin" : ""}
                    />
                  }
                  iconPosition="start"
                  className="px-3!"
                >
                  {updateStatus?.phase === "checking" ? "检查中…" : "检查更新"}
                </GlassButton>
              )}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[12.5px] opacity-80">启动时自动检查更新</span>
              <Switch
                size="sm"
                color="#007AFF"
                label=""
                checked={appPrefs.update.autoCheck}
                onChange={(checked) =>
                  void onSaveAutoCheck(checked).catch((e) => onNotify(String(e), "error"))
                }
              />
            </div>
          </div>
        </div>

        <GlassDialogFooter>
          <GlassButton
            type="button"
            size="lg"
            material="tinted"
            onClick={onClose}
            className="bg-[#007AFF] text-white dark:bg-[#0A84FF]"
          >
            完成
          </GlassButton>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
}
