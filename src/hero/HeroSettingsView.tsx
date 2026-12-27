import { useEffect, useState } from "react";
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
import {
  Button,
  Card,
  Chip,
  Description,
  Input,
  Label,
  Radio,
  RadioGroup,
  Separator,
  Surface,
  Tabs,
  TextField,
  Tooltip,
} from "@heroui/react";
import { formatSize } from "@/lib/format";
import { api, pickFolder } from "@/lib/tauri";
import type { NotifyTone } from "@/shell-types";
import type {
  AppConfig,
  AppPrefs,
  AppUpdateStatus,
  ArchiveAction,
  ProxyConfig,
  ProxyMode,
  ThemeMode,
  UiStyle,
} from "@/types";
import { SettingSwitchRow } from "./HeroPrimitives";

interface HeroSettingsViewProps {
  repoPath: string;
  packageCount: number;
  installedCount: number;
  totalSizeBytes: number;
  appVersion: string;
  config: AppConfig;
  uiStyle: UiStyle;
  appPrefs: AppPrefs;
  updateStatus: AppUpdateStatus | null;
  onChangeUiStyle: (next: UiStyle) => void;
  onChangeTheme: (next: ThemeMode) => void;
  onSwitchRepo: (path: string) => void;
  onRevealRepo: () => void;
  onUpdateConfig: (next: AppConfig) => void;
  onSaveProxy: (proxy: ProxyConfig) => Promise<void>;
  onSaveAutoCheck: (autoCheck: boolean) => Promise<void>;
  onCheckUpdate: () => Promise<void>;
  onOpenUpdateDialog: () => void;
  onNotify: (text: string, tone?: NotifyTone) => void;
}

export function HeroSettingsView({
  repoPath,
  packageCount,
  installedCount,
  totalSizeBytes,
  appVersion,
  config,
  uiStyle,
  appPrefs,
  updateStatus,
  onChangeUiStyle,
  onChangeTheme,
  onSwitchRepo,
  onRevealRepo,
  onUpdateConfig,
  onSaveProxy,
  onSaveAutoCheck,
  onCheckUpdate,
  onOpenUpdateDialog,
  onNotify,
}: HeroSettingsViewProps) {
  const [portableRoot, setPortableRoot] = useState(config.portableExtractRoot);
  const [proxyMode, setProxyMode] = useState<ProxyMode>(appPrefs.proxy.mode);
  const [proxyUrl, setProxyUrl] = useState<string>(appPrefs.proxy.url);
  const [detectedProxy, setDetectedProxy] = useState<string | null>(null);
  const [scanningProxy, setScanningProxy] = useState(false);

  useEffect(() => {
    setPortableRoot(config.portableExtractRoot);
  }, [config.portableExtractRoot]);

  useEffect(() => {
    setProxyMode(appPrefs.proxy.mode);
    setProxyUrl(appPrefs.proxy.url);
  }, [appPrefs.proxy.mode, appPrefs.proxy.url]);

  const scanSystemProxy = async (showNotice = false) => {
    setScanningProxy(true);
    try {
      const found = await api.detectSystemProxy();
      setDetectedProxy(found);
      if (showNotice) {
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
    void scanSystemProxy(false);
  }, []);

  const commitPortableRoot = () => {
    const trimmed = portableRoot.trim();
    if (trimmed !== config.portableExtractRoot) {
      onUpdateConfig({ ...config, portableExtractRoot: trimmed });
      onNotify("已保存便携解压目录", "success");
    }
  };

  const handlePickRepo = async () => {
    const picked = await pickFolder("选择软件仓库根目录", repoPath);
    if (picked) onSwitchRepo(picked);
  };

  const handlePickPortable = async () => {
    const picked = await pickFolder(
      "选择便携软件默认解压根目录",
      portableRoot || config.portableExtractRoot,
    );
    if (picked) {
      setPortableRoot(picked);
      onUpdateConfig({ ...config, portableExtractRoot: picked });
      onNotify("已更新便携解压目录", "success");
    }
  };

  const commitProxy = async (mode: ProxyMode, url: string, showNotice = false) => {
    if (mode === "custom" && !url.trim()) {
      onNotify("请输入代理地址，或切换为系统代理 / 直连", "error");
      return;
    }
    try {
      await onSaveProxy({ mode, url: url.trim() });
      if (showNotice) onNotify("网络代理已保存", "success");
    } catch (e) {
      onNotify(String(e), "error");
    }
  };

  const hasActionableUpdate = Boolean(
    updateStatus?.latestWindows &&
      (!updateStatus.skipped ||
        updateStatus.phase === "downloading" ||
        updateStatus.phase === "verifying" ||
        updateStatus.phase === "ready_to_install"),
  );

  return (
    <div className="mx-auto max-w-[1140px] space-y-5 pb-8">
      {/* Card 1: Appearance & Interface Theme */}
      <Card className="p-5">
        <Card.Header className="min-h-8 flex-row items-center justify-between gap-3">
          <Card.Title className="text-[15px]">外观与界面风格</Card.Title>
          <Chip size="sm" variant="soft" color="accent">
            实时切换
          </Chip>
        </Card.Header>

        <Card.Content className="space-y-4 pt-2">
          <RadioGroup
            aria-label="界面风格"
            variant="secondary"
            value={uiStyle}
            onChange={(val) => {
              if (val === "heroui" || val === "glass") {
                onChangeUiStyle(val);
              }
            }}
            className="gap-2.5"
          >
            <Label className="text-xs text-muted">界面主题风格</Label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Radio value="heroui" className="group h-full w-full">
                <Radio.Content className="relative flex h-full w-full cursor-pointer items-start gap-3 rounded-2xl border border-border bg-surface-secondary/70 p-4 transition-all data-[hovered=true]:bg-surface-secondary data-[selected=true]:border-accent data-[selected=true]:bg-accent-soft/65 group-data-[selected=true]:border-accent group-data-[selected=true]:bg-accent-soft/65">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <Sparkles className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1 pr-6">
                    <div className="text-[13.5px] font-semibold text-foreground">
                      HeroUI 精密控制台
                    </div>
                    <Description className="mt-0.5 text-xs">
                      三层石板表面、内联检视面板与独立队列工作台
                    </Description>
                  </div>
                  <Radio.Control className="absolute top-3.5 right-3.5">
                    <Radio.Indicator />
                  </Radio.Control>
                </Radio.Content>
              </Radio>

              <Radio value="glass" className="group h-full w-full">
                <Radio.Content className="relative flex h-full w-full cursor-pointer items-start gap-3 rounded-2xl border border-border bg-surface-secondary/70 p-4 transition-all data-[hovered=true]:bg-surface-secondary data-[selected=true]:border-accent data-[selected=true]:bg-accent-soft/65 group-data-[selected=true]:border-accent group-data-[selected=true]:bg-accent-soft/65">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-default text-foreground">
                    <Layers className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1 pr-6">
                    <div className="text-[13.5px] font-semibold text-foreground">
                      液态玻璃（经典版）
                    </div>
                    <Description className="mt-0.5 text-xs">
                      保留原版悬浮胶囊导航、灵动栏与 WebGL 液态折射
                    </Description>
                  </div>
                  <Radio.Control className="absolute top-3.5 right-3.5">
                    <Radio.Indicator />
                  </Radio.Control>
                </Radio.Content>
              </Radio>
            </div>
          </RadioGroup>

          <Separator />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13px] font-medium text-foreground">
              深浅色彩模式
            </span>
            <Tabs
              selectedKey={config.theme}
              onSelectionChange={(key) => {
                if (key === "system" || key === "light" || key === "dark") {
                  onChangeTheme(key);
                }
              }}
              className="w-auto"
            >
              <Tabs.ListContainer>
                <Tabs.List aria-label="深浅色彩模式" className="p-0.5">
                  <Tabs.Tab id="system" className="h-8 gap-1.5 px-3 text-xs">
                    <Monitor className="size-3.5" />
                    跟随系统
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="light" className="h-8 gap-1.5 px-3 text-xs">
                    <Sun className="size-3.5" />
                    浅色
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="dark" className="h-8 gap-1.5 px-3 text-xs">
                    <Moon className="size-3.5" />
                    深色
                    <Tabs.Indicator />
                  </Tabs.Tab>
                </Tabs.List>
              </Tabs.ListContainer>
            </Tabs>
          </div>
        </Card.Content>
      </Card>

      {/* Card 2: Repository & Portable Extraction */}
      <Card className="p-5">
        <Card.Header className="min-h-8 flex-row items-center justify-between gap-3">
          <Card.Title className="text-[15px]">软件仓库与解压路径</Card.Title>
          <div className="flex shrink-0 items-center gap-2 font-mono text-xs text-muted tabular-nums">
            <span>{packageCount} 项</span>
            <span>·</span>
            <span>已装 {installedCount}</span>
            <span>·</span>
            <span>{formatSize(totalSizeBytes)}</span>
          </div>
        </Card.Header>

        <Card.Content className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted">当前软件仓库根目录</Label>
            <div className="flex items-center gap-2">
              <Tooltip>
                <Tooltip.Trigger className="min-w-0 flex-1">
                  <Surface
                    variant="secondary"
                    className="flex h-9 w-full items-center truncate rounded-xl border border-border/60 px-3 font-mono text-[12.5px] text-foreground"
                  >
                    <span className="truncate">{repoPath || "未选择"}</span>
                  </Surface>
                </Tooltip.Trigger>
                <Tooltip.Content>{repoPath || "未选择"}</Tooltip.Content>
              </Tooltip>

              {repoPath && (
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={onRevealRepo}
                  className="h-9 shrink-0 [&_svg]:size-3.5"
                >
                  <FolderOpen />
                  打开目录
                </Button>
              )}

              <Button
                size="sm"
                variant="primary"
                onPress={() => void handlePickRepo()}
                className="h-9 shrink-0 [&_svg]:size-3.5"
              >
                <FolderOpen />
                更换仓库
              </Button>
            </div>
          </div>

          <div className="flex items-end gap-2">
            <TextField
              fullWidth
              variant="secondary"
              value={portableRoot}
              onChange={setPortableRoot}
            >
              <Label className="text-xs text-muted">
                便携压缩包默认解压根目录
              </Label>
              <Input
                variant="secondary"
                onBlur={commitPortableRoot}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitPortableRoot();
                }}
                placeholder="例如：D:\Portable"
                className="h-9 font-mono text-[12.5px]"
              />
            </TextField>
            <Button
              size="sm"
              variant="secondary"
              onPress={() => void handlePickPortable()}
              className="h-9 shrink-0 [&_svg]:size-3.5"
            >
              <FolderOpen />
              选择目录
            </Button>
          </div>

          <Separator />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13px] font-medium text-foreground">
              压缩包默认双击与批量动作
            </span>
            <Tabs
              selectedKey={config.defaultArchiveAction}
              onSelectionChange={(key) => {
                if (key === "open" || key === "extract") {
                  onUpdateConfig({
                    ...config,
                    defaultArchiveAction: key as ArchiveAction,
                  });
                }
              }}
              className="w-auto"
            >
              <Tabs.ListContainer>
                <Tabs.List aria-label="压缩包默认动作" className="p-0.5">
                  <Tabs.Tab id="open" className="h-8 px-3 text-xs">
                    系统默认打开
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="extract" className="h-8 px-3 text-xs">
                    解压到便携目录
                    <Tabs.Indicator />
                  </Tabs.Tab>
                </Tabs.List>
              </Tabs.ListContainer>
            </Tabs>
          </div>
        </Card.Content>
      </Card>

      {/* Card 3: Network Proxy & App Updates */}
      <Card className="p-5">
        <Card.Header className="min-h-10 flex-row items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Card.Title className="shrink-0 text-[15px]">
              Package Manager{" "}
              <span className="font-mono text-accent tabular-nums">
                V{appVersion}
              </span>
            </Card.Title>
            {updateStatus?.latestWindows ? (
              <Chip
                size="sm"
                variant="soft"
                color="accent"
                className="shrink-0 font-mono tabular-nums"
              >
                {updateStatus.phase === "downloading"
                  ? `下载中 ${updateStatus.percent}%`
                  : updateStatus.phase === "verifying"
                    ? "校验中…"
                    : updateStatus.phase === "ready_to_install"
                      ? `待重启 V${updateStatus.latestWindows.version}`
                      : `新版 V${updateStatus.latestWindows.version}`}
              </Chip>
            ) : updateStatus?.phase === "up_to_date" && !updateStatus.error ? (
              <Chip size="sm" variant="soft" color="success" className="shrink-0">
                已是最新
              </Chip>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {hasActionableUpdate && updateStatus?.latestWindows ? (
              <Button
                size="sm"
                variant="primary"
                onPress={onOpenUpdateDialog}
                className="[&_svg]:size-3.5"
              >
                <Download />
                {updateStatus.phase === "downloading"
                  ? `下载中 ${updateStatus.percent}%`
                  : updateStatus.phase === "ready_to_install"
                    ? "重启并更新"
                    : `升级 V${updateStatus.latestWindows.version}`}
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                isDisabled={updateStatus?.phase === "checking"}
                onPress={() => void onCheckUpdate()}
                className="[&_svg]:size-3.5"
              >
                <RefreshCw
                  className={
                    updateStatus?.phase === "checking"
                      ? "animate-spin"
                      : undefined
                  }
                />
                {updateStatus?.phase === "checking" ? "检查中…" : "检查更新"}
              </Button>
            )}
          </div>
        </Card.Header>

        <Card.Content className="space-y-4 pt-2">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-foreground">
                更新网络代理
              </span>
              <Tabs
                selectedKey={proxyMode}
                onSelectionChange={(key) => {
                  if (key === "system" || key === "custom" || key === "direct") {
                    setProxyMode(key);
                    if (key === "custom") {
                      const seed = proxyUrl.trim() || detectedProxy || "";
                      setProxyUrl(seed);
                      if (seed) void commitProxy("custom", seed, false);
                    } else {
                      void commitProxy(key, proxyUrl, false);
                      if (key === "system") void scanSystemProxy(false);
                    }
                  }
                }}
                className="w-auto"
              >
                <Tabs.ListContainer>
                  <Tabs.List aria-label="网络代理模式" className="p-0.5">
                    <Tabs.Tab id="system" className="h-8 gap-1.5 px-3 text-xs">
                      <Globe className="size-3.5" />
                      系统代理
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab id="custom" className="h-8 gap-1.5 px-3 text-xs">
                      <SlidersHorizontal className="size-3.5" />
                      自定义
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab id="direct" className="h-8 gap-1.5 px-3 text-xs">
                      <Ban className="size-3.5" />
                      直连
                      <Tabs.Indicator />
                    </Tabs.Tab>
                  </Tabs.List>
                </Tabs.ListContainer>
              </Tabs>
            </div>

            {proxyMode !== "direct" && (
              <div className="flex items-center gap-2">
                <Input
                  variant="secondary"
                  value={proxyMode === "system" ? (detectedProxy ?? "") : proxyUrl}
                  onChange={(e) => {
                    if (proxyMode === "system") setProxyMode("custom");
                    setProxyUrl(e.target.value);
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
                  className="h-9 flex-1 font-mono text-[12.5px]"
                />
                {proxyMode === "custom" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onPress={() => void commitProxy("custom", proxyUrl, true)}
                    className="h-9 shrink-0"
                  >
                    保存
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  isDisabled={scanningProxy}
                  onPress={async () => {
                    const found = await scanSystemProxy(true);
                    if (found && proxyMode === "custom" && !proxyUrl.trim()) {
                      setProxyUrl(found);
                    }
                  }}
                  className="h-9 shrink-0 [&_svg]:size-3.5"
                >
                  <RefreshCw
                    className={scanningProxy ? "animate-spin" : undefined}
                  />
                  扫描系统代理
                </Button>
              </div>
            )}
          </div>

          <Separator />

          <SettingSwitchRow
            label="启动时自动检查更新"
            description="后台静默核验 GitHub Release，发现新版仅在侧栏轻提示"
            checked={appPrefs.update.autoCheck}
            onChange={(checked) =>
              void onSaveAutoCheck(checked).catch((e) =>
                onNotify(String(e), "error"),
              )
            }
          />
        </Card.Content>
      </Card>
    </div>
  );
}
