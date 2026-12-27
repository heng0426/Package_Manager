import { useEffect, useMemo, useState } from "react";
import {
  Check,
  FolderArchive,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
  Zap,
} from "lucide-react";
import {
  Button,
  Card,
  Chip,
  Input,
  Label,
  Meter,
  ScrollShadow,
  Separator,
  Surface,
  Tabs,
  Tooltip,
} from "@heroui/react";
import { formatDate, formatSize, kindLabel } from "@/lib/format";
import type {
  ArchiveAction,
  CategoryInfo,
  DeployProfile,
  PackageItem,
  PackageOverride,
} from "@/types";
import {
  HERO_PROFILE_ICONS,
  HeroPackageIcon,
  SettingSwitchRow,
} from "./HeroPrimitives";

const SILENT_PRESETS = ["/S", "/VERYSILENT", "/SILENT", "/qn", "/quiet"];

interface HeroInspectorPanelProps {
  focusedPkg: PackageItem | null;
  selectedPackages: PackageItem[];
  overrides: Record<string, PackageOverride>;
  defaultArchiveAction: ArchiveAction;
  portableExtractRoot: string;
  profiles: DeployProfile[];
  categories: CategoryInfo[];
  totalCount: number;
  installedCount: number;
  totalSizeBytes: number;
  dropCategoryLabel: string;
  onClearFocus: () => void;
  onDeselectPackage: (id: string) => void;
  onClearSelection: () => void;
  onQuickAction: (pkg: PackageItem) => void;
  onLaunchDefault: (pkg: PackageItem) => void;
  onLaunchAdmin: (pkg: PackageItem) => void;
  onExtractPackage: (pkg: PackageItem) => void;
  onSaveOverride: (pkgId: string, ov: PackageOverride | null) => void;
  onAddToProfile: (ids: string[]) => void;
  onMovePackage: (pkg: PackageItem) => void;
  onRenamePackage: (pkg: PackageItem) => void;
  onRevealPackage: (pkg: PackageItem) => void;
  onTrashPackages: (ids: string[]) => void;
  onStartBatchQueue: (ids: string[], mode: "sequential" | "parallel") => void;
  onOpenProfile: (profileId: string) => void;
  onCreateProfile: () => void;
  onCreateCategory: () => void;
}

export function HeroInspectorPanel({
  focusedPkg,
  selectedPackages,
  overrides,
  defaultArchiveAction,
  portableExtractRoot,
  profiles,
  categories,
  totalCount,
  installedCount,
  totalSizeBytes,
  dropCategoryLabel,
  onClearFocus,
  onDeselectPackage,
  onClearSelection,
  onQuickAction,
  onLaunchDefault,
  onLaunchAdmin,
  onExtractPackage,
  onSaveOverride,
  onAddToProfile,
  onMovePackage,
  onRenamePackage,
  onRevealPackage,
  onTrashPackages,
  onStartBatchQueue,
  onOpenProfile,
  onCreateProfile,
  onCreateCategory,
}: HeroInspectorPanelProps) {
  const initialOv = focusedPkg ? overrides[focusedPkg.id] : undefined;

  const [silentArgs, setSilentArgs] = useState("");
  const [runAsAdmin, setRunAsAdmin] = useState(false);
  const [archiveAction, setArchiveAction] =
    useState<ArchiveAction>(defaultArchiveAction);
  const [extractSubdir, setExtractSubdir] = useState("");

  useEffect(() => {
    if (!focusedPkg) return;
    setSilentArgs(initialOv?.silentArgs ?? "");
    setRunAsAdmin(initialOv?.runAsAdmin ?? false);
    setArchiveAction(initialOv?.archiveAction ?? defaultArchiveAction);
    setExtractSubdir(initialOv?.extractSubdir ?? focusedPkg.displayName);
  }, [focusedPkg?.id, initialOv, defaultArchiveAction, focusedPkg?.displayName]);

  const overrideDirty = useMemo(() => {
    if (!focusedPkg) return false;
    if (focusedPkg.kind === "installer") {
      return (
        silentArgs.trim() !== (initialOv?.silentArgs ?? "").trim() ||
        runAsAdmin !== (initialOv?.runAsAdmin ?? false)
      );
    }
    if (focusedPkg.kind === "archive") {
      const savedAction = initialOv?.archiveAction ?? defaultArchiveAction;
      const savedSubdir = initialOv?.extractSubdir ?? focusedPkg.displayName;
      return (
        archiveAction !== savedAction ||
        extractSubdir.trim() !== savedSubdir.trim()
      );
    }
    return false;
  }, [
    focusedPkg,
    initialOv,
    silentArgs,
    runAsAdmin,
    archiveAction,
    extractSubdir,
    defaultArchiveAction,
  ]);

  const handleSaveOverride = () => {
    if (!focusedPkg) return;
    const trimmedSilent = silentArgs.trim();
    const trimmedSubdir = extractSubdir.trim();
    const isArchive = focusedPkg.kind === "archive";

    const empty =
      !trimmedSilent &&
      !runAsAdmin &&
      (!isArchive ||
        (archiveAction === defaultArchiveAction &&
          trimmedSubdir === focusedPkg.displayName));

    if (empty) {
      onSaveOverride(focusedPkg.id, null);
    } else {
      onSaveOverride(focusedPkg.id, {
        silentArgs: trimmedSilent || null,
        runAsAdmin,
        archiveAction: isArchive ? archiveAction : null,
        extractSubdir: isArchive && trimmedSubdir ? trimmedSubdir : null,
      });
    }
  };

  // Mode 2: Multi-Selection Staging Panel
  if (selectedPackages.length >= 2) {
    const batchIds = selectedPackages.map((p) => p.id);
    const batchBytes = selectedPackages.reduce((s, p) => s + p.sizeBytes, 0);
    const batchUninstalled = selectedPackages.filter((p) => !p.installed).length;

    return (
      <Card className="flex h-full flex-col overflow-hidden p-0">
        <div className="flex min-h-13 shrink-0 items-center justify-between gap-2 border-b border-separator px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-[14px] font-semibold text-foreground">
              批量部署暂存
            </span>
            <Chip
              size="sm"
              variant="soft"
              color="accent"
              className="font-mono tabular-nums"
            >
              {selectedPackages.length} 项
            </Chip>
          </div>
          <Tooltip>
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="清空已选"
              onPress={onClearSelection}
              className="size-7 min-w-7 text-muted hover:text-foreground [&_svg]:size-3.5"
            >
              <X />
            </Button>
            <Tooltip.Content>取消全部勾选</Tooltip.Content>
          </Tooltip>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3.5 p-4">
          <Surface
            variant="secondary"
            className="grid grid-cols-2 gap-2 rounded-xl p-2.5"
          >
            <div className="rounded-lg bg-surface px-2.5 py-2">
              <div className="text-[11px] text-muted">待装数量</div>
              <div className="mt-0.5 font-mono text-[14px] font-semibold text-accent tabular-nums">
                {batchUninstalled} / {selectedPackages.length}
              </div>
            </div>
            <div className="rounded-lg bg-surface px-2.5 py-2">
              <div className="text-[11px] text-muted">合计体积</div>
              <div className="mt-0.5 font-mono text-[14px] font-semibold text-foreground tabular-nums">
                {formatSize(batchBytes)}
              </div>
            </div>
          </Surface>

          <div className="space-y-2">
            <Button
              size="sm"
              variant="primary"
              fullWidth
              onPress={() => onStartBatchQueue(batchIds, "sequential")}
              className="[&_svg]:size-3.5"
            >
              <Play fill="currentColor" />
              顺序队列安装
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant="secondary"
                onPress={() => onStartBatchQueue(batchIds, "parallel")}
                className="[&_svg]:size-3.5"
              >
                <Zap />
                同时打开
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => onAddToProfile(batchIds)}
                className="[&_svg]:size-3.5"
              >
                <FolderPlus />
                加入方案
              </Button>
            </div>
          </div>

          <Separator />

          <ScrollShadow className="min-h-0 flex-1 space-y-1.5 pr-0.5">
            {selectedPackages.map((pkg) => (
              <Surface
                key={pkg.id}
                variant="secondary"
                className="flex h-10 items-center gap-2 rounded-xl px-2.5"
              >
                <HeroPackageIcon
                  iconKey={pkg.iconKey}
                  kind={pkg.kind}
                  size="xs"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-medium text-foreground">
                    {pkg.displayName}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-muted tabular-nums">
                  {formatSize(pkg.sizeBytes)}
                </span>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label={`移出 ${pkg.displayName}`}
                  onPress={() => onDeselectPackage(pkg.id)}
                  className="size-6 min-w-6 text-muted hover:text-foreground [&_svg]:size-3"
                >
                  <X />
                </Button>
              </Surface>
            ))}
          </ScrollShadow>

          <Button
            size="sm"
            variant="danger-soft"
            fullWidth
            onPress={() => onTrashPackages(batchIds)}
            className="shrink-0 [&_svg]:size-3.5"
          >
            <Trash2 />
            批量移入回收站（{selectedPackages.length}）
          </Button>
        </div>
      </Card>
    );
  }

  // Mode 1: Single Package Inspector & Inline Launch Config
  if (focusedPkg) {
    const effectiveArchiveAction =
      initialOv?.archiveAction ?? defaultArchiveAction;
    const primaryActionLabel =
      focusedPkg.kind === "archive"
        ? effectiveArchiveAction === "extract"
          ? "解压到便携目录"
          : "系统默认打开"
        : "打开安装";
    const trimmedExtractRoot = portableExtractRoot.trim().replace(/\\+$/, "");
    const previewExtractPath = trimmedExtractRoot
      ? `${trimmedExtractRoot}\\${extractSubdir.trim() || focusedPkg.displayName}`
      : "";

    return (
      <Card className="flex h-full flex-col overflow-hidden p-0">
        {/* Inspector Header */}
        <div className="flex shrink-0 items-start gap-3 border-b border-separator px-4 py-3.5">
          <HeroPackageIcon
            iconKey={focusedPkg.iconKey}
            kind={focusedPkg.kind}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <div className="flex h-6 items-center justify-between gap-2">
              <Tooltip>
                <Tooltip.Trigger className="min-w-0 truncate">
                  <span className="text-[14px] font-semibold text-foreground">
                    {focusedPkg.displayName}
                  </span>
                </Tooltip.Trigger>
                <Tooltip.Content>{focusedPkg.displayName}</Tooltip.Content>
              </Tooltip>

              <Tooltip>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="返回概览"
                  onPress={onClearFocus}
                  className="size-6 min-w-6 shrink-0 text-muted hover:text-foreground [&_svg]:size-3.5"
                >
                  <X />
                </Button>
                <Tooltip.Content>关闭检视</Tooltip.Content>
              </Tooltip>
            </div>

            <Tooltip>
              <Tooltip.Trigger className="mt-0.5 block max-w-full truncate">
                <span className="font-mono text-[11px] text-muted">
                  {focusedPkg.fileName}
                </span>
              </Tooltip.Trigger>
              <Tooltip.Content>{focusedPkg.fullPath}</Tooltip.Content>
            </Tooltip>
          </div>
        </div>

        {/* Inspector Scrollable Body */}
        <div className="scroll-stable min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {/* Status Row */}
          <div className="flex h-6 flex-nowrap items-center gap-1.5 overflow-hidden whitespace-nowrap">
            <Chip
              size="sm"
              variant="soft"
              color={focusedPkg.installed ? "success" : "default"}
              className="shrink-0 gap-1"
            >
              <span
                className={`size-1.5 rounded-full ${
                  focusedPkg.installed ? "bg-success" : "bg-muted/60"
                }`}
              />
              {focusedPkg.installed
                ? focusedPkg.installedVersion
                  ? `已装 ${focusedPkg.installedVersion}`
                  : "当前系统已装"
                : "未安装"}
            </Chip>
            <Chip
              size="sm"
              variant="soft"
              color={
                focusedPkg.kind === "archive"
                  ? "warning"
                  : focusedPkg.kind === "registry"
                    ? "accent"
                    : "default"
              }
              className="shrink-0 font-mono"
            >
              {kindLabel(focusedPkg.extension)}
            </Chip>
            {focusedPkg.version && (
              <Chip
                size="sm"
                variant="soft"
                color="default"
                className="min-w-0 truncate font-mono tabular-nums"
              >
                {focusedPkg.version}
              </Chip>
            )}
          </div>

          {/* Direct Execution Actions */}
          <div className="space-y-2">
            <Button
              size="sm"
              variant="primary"
              fullWidth
              onPress={() => onQuickAction(focusedPkg)}
              className="[&_svg]:size-3.5"
            >
              {focusedPkg.kind === "archive" ? (
                <FolderArchive />
              ) : (
                <Play fill="currentColor" />
              )}
              {primaryActionLabel}
            </Button>

            <div className="grid grid-cols-2 gap-2">
              {focusedPkg.kind === "installer" && (
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={() => onLaunchAdmin(focusedPkg)}
                  className="[&_svg]:size-3.5"
                >
                  <Shield />
                  管理员运行
                </Button>
              )}
              {focusedPkg.kind === "archive" &&
                (effectiveArchiveAction === "extract" ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onPress={() => onLaunchDefault(focusedPkg)}
                    className="[&_svg]:size-3.5"
                  >
                    <Play fill="currentColor" />
                    默认打开
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onPress={() => onExtractPackage(focusedPkg)}
                    className="[&_svg]:size-3.5"
                  >
                    <FolderArchive />
                    解压便携目录
                  </Button>
                ))}
              <Button
                size="sm"
                variant="secondary"
                onPress={() => onAddToProfile([focusedPkg.id])}
                className={`${
                  focusedPkg.kind === "registry" ? "col-span-2" : ""
                } [&_svg]:size-3.5`}
              >
                <FolderPlus />
                加入方案
              </Button>
            </div>
          </div>

          {/* Technical Spec Grid */}
          <Surface
            variant="secondary"
            className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-xl p-3"
          >
            <div className="min-w-0">
              <div className="text-[10.5px] text-muted">所属分类</div>
              <div className="mt-0.5 truncate text-[12px] font-medium text-foreground">
                {focusedPkg.categoryName}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10.5px] text-muted">文件体积</div>
              <div className="mt-0.5 font-mono text-[12px] font-medium text-foreground tabular-nums">
                {formatSize(focusedPkg.sizeBytes)}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10.5px] text-muted">修改日期</div>
              <div className="mt-0.5 font-mono text-[12px] font-medium text-foreground tabular-nums">
                {formatDate(focusedPkg.modifiedAt) || "—"}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10.5px] text-muted">架构 / 类型</div>
              <div className="mt-0.5 truncate font-mono text-[12px] font-medium text-foreground">
                {focusedPkg.arch || (focusedPkg.isPortable ? "Portable" : kindLabel(focusedPkg.extension))}
              </div>
            </div>
          </Surface>

          {/* Inline Launch & Silent Parameter Config */}
          {(focusedPkg.kind === "installer" || focusedPkg.kind === "archive") && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex min-h-7 items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-foreground">
                    {focusedPkg.kind === "installer"
                      ? "启动与静默参数"
                      : "压缩包解压策略"}
                  </span>
                  {overrideDirty && (
                    <div className="flex shrink-0 items-center gap-1">
                      <Tooltip>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          aria-label="重置更改"
                          onPress={() => {
                            setSilentArgs(initialOv?.silentArgs ?? "");
                            setRunAsAdmin(initialOv?.runAsAdmin ?? false);
                            setArchiveAction(
                              initialOv?.archiveAction ?? defaultArchiveAction,
                            );
                            setExtractSubdir(
                              initialOv?.extractSubdir ?? focusedPkg.displayName,
                            );
                          }}
                          className="size-7 min-w-7 text-muted hover:text-foreground [&_svg]:size-3.5"
                        >
                          <RotateCcw />
                        </Button>
                        <Tooltip.Content>还原未保存修改</Tooltip.Content>
                      </Tooltip>
                      <Button
                        size="sm"
                        variant="secondary"
                        onPress={handleSaveOverride}
                        className="h-7 border-accent/50 px-2.5 text-xs text-accent [&_svg]:size-3"
                      >
                        <Save />
                        保存
                      </Button>
                    </div>
                  )}
                </div>

                {focusedPkg.kind === "installer" && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label className="text-[11.5px] text-muted">
                        静默参数（留空正常打开向导）
                      </Label>
                      <Input
                        variant="secondary"
                        value={silentArgs}
                        onChange={(e) => setSilentArgs(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && overrideDirty) {
                            handleSaveOverride();
                          }
                        }}
                        placeholder="如 /S 或 /VERYSILENT"
                        aria-label="静默安装参数"
                        className="h-8.5 w-full font-mono text-xs"
                      />
                      <div className="flex flex-wrap gap-1">
                        {SILENT_PRESETS.map((flag) => {
                          const active = silentArgs.trim() === flag;
                          return (
                            <button
                              key={flag}
                              type="button"
                              onClick={() =>
                                setSilentArgs(active ? "" : flag)
                              }
                              className={`inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border px-2 font-mono text-[11px] transition-colors ${
                                active
                                  ? "border-accent bg-accent-soft font-medium text-accent"
                                  : "border-border bg-surface-secondary text-muted hover:bg-surface-tertiary hover:text-foreground"
                              }`}
                            >
                              {active && <Check className="size-2.5" />}
                              {flag}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <SettingSwitchRow
                      label="以管理员身份运行"
                      description="队列与单次安装自动请求提权"
                      checked={runAsAdmin}
                      onChange={setRunAsAdmin}
                    />
                  </div>
                )}

                {focusedPkg.kind === "archive" && (
                  <div className="space-y-3">
                    <Tabs
                      selectedKey={archiveAction}
                      onSelectionChange={(key) => {
                        if (key === "open" || key === "extract") {
                          setArchiveAction(key);
                        }
                      }}
                      className="w-full"
                    >
                      <Tabs.ListContainer>
                        <Tabs.List aria-label="压缩包批量动作" className="w-full p-0.5">
                          <Tabs.Tab id="open" className="h-7.5 flex-1 text-xs">
                            默认打开
                            <Tabs.Indicator />
                          </Tabs.Tab>
                          <Tabs.Tab id="extract" className="h-7.5 flex-1 text-xs">
                            解压便携目录
                            <Tabs.Indicator />
                          </Tabs.Tab>
                        </Tabs.List>
                      </Tabs.ListContainer>
                    </Tabs>

                    <div className="space-y-1.5">
                      <Label className="text-[11.5px] text-muted">
                        解压子目录名
                      </Label>
                      <Input
                        variant="secondary"
                        value={extractSubdir}
                        onChange={(e) => setExtractSubdir(e.target.value)}
                        aria-label="解压子目录名"
                        className="h-8.5 w-full font-mono text-xs"
                      />
                      {previewExtractPath ? (
                        <Tooltip>
                          <Tooltip.Trigger className="block max-w-full truncate">
                            <span className="font-mono text-[11px] text-muted">
                              {previewExtractPath}
                            </span>
                          </Tooltip.Trigger>
                          <Tooltip.Content>{previewExtractPath}</Tooltip.Content>
                        </Tooltip>
                      ) : (
                        <div className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          未配置解压根目录，请先在「应用设置」中指定
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          <Separator />

          {/* File Maintenance Actions */}
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                onPress={() => onMovePackage(focusedPkg)}
                className="px-2 text-xs [&_svg]:size-3.5"
              >
                <FolderInput />
                移动
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => onRenamePackage(focusedPkg)}
                className="px-2 text-xs [&_svg]:size-3.5"
              >
                <Pencil />
                重命名
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => onRevealPackage(focusedPkg)}
                className="px-2 text-xs [&_svg]:size-3.5"
              >
                <FolderOpen />
                定位
              </Button>
            </div>

            <Button
              size="sm"
              variant="danger-soft"
              fullWidth
              onPress={() => onTrashPackages([focusedPkg.id])}
              className="[&_svg]:size-3.5"
            >
              <Trash2 />
              移入回收站
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  // Mode 3: Repository Overview Console (default when nothing focused)
  const coveragePct =
    totalCount > 0 ? Math.round((installedCount / totalCount) * 100) : 0;
  const uninstalledCount = Math.max(0, totalCount - installedCount);

  return (
    <Card className="flex h-full flex-col overflow-hidden p-0">
      <div className="flex min-h-13 shrink-0 items-center justify-between border-b border-separator px-4 py-3">
        <span className="text-[14px] font-semibold text-foreground">
          仓库运行概览
        </span>
        <span className="font-mono text-xs text-muted tabular-nums">
          {categories.length} 分类
        </span>
      </div>

      <div className="scroll-stable min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {/* Coverage Telemetry */}
        <Surface variant="secondary" className="space-y-3 rounded-xl p-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-muted">系统已装覆盖率</span>
            <span className="font-mono text-[16px] font-semibold text-foreground tabular-nums">
              {coveragePct}%
            </span>
          </div>

          <Meter
            aria-label="已装软件覆盖率"
            size="sm"
            color="accent"
            value={coveragePct}
            className="block w-full"
          >
            <Meter.Track className="h-1.5 bg-border/80">
              <Meter.Fill />
            </Meter.Track>
          </Meter>

          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            <div className="rounded-lg bg-surface px-2 py-1.5 text-center">
              <div className="text-[10.5px] text-muted">待装</div>
              <div className="mt-0.5 flex h-5 items-center justify-center font-mono text-[12.5px] font-semibold text-accent tabular-nums">
                {uninstalledCount}
              </div>
            </div>
            <div className="rounded-lg bg-surface px-2 py-1.5 text-center">
              <div className="text-[10.5px] text-muted">已装</div>
              <div className="mt-0.5 flex h-5 items-center justify-center font-mono text-[12.5px] font-semibold text-success tabular-nums">
                {installedCount}
              </div>
            </div>
            <div className="rounded-lg bg-surface px-2 py-1.5 text-center">
              <div className="text-[10.5px] text-muted">体积</div>
              <div className="mt-0.5 flex h-5 items-center justify-center truncate font-mono text-[12px] font-semibold text-foreground tabular-nums">
                {formatSize(totalSizeBytes)}
              </div>
            </div>
          </div>
        </Surface>

        {/* Quick Deploy Profiles */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-foreground">
              快捷装机方案
            </span>
            <Button
              size="sm"
              variant="ghost"
              onPress={onCreateProfile}
              className="h-7 px-2 text-xs text-muted hover:text-foreground [&_svg]:size-3.5"
            >
              <Plus />
              新建
            </Button>
          </div>

          {profiles.length === 0 ? (
            <Surface
              variant="secondary"
              className="rounded-xl border border-dashed border-border px-3 py-5 text-center text-xs text-muted"
            >
              新建方案，一键顺序部署常用软件
            </Surface>
          ) : (
            <div className="space-y-1.5">
              {profiles.map((p) => {
                const IconComp = HERO_PROFILE_ICONS[p.icon] ?? Sparkles;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onOpenProfile(p.id)}
                    className="flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-surface-secondary px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-surface-tertiary"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <IconComp className="size-3.5 shrink-0 text-accent" />
                      <span className="truncate">{p.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11.5px] text-muted tabular-nums">
                      {p.items.length} 项
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <Separator />

        {/* Drop Target Hint + Quick Category */}
        <Surface
          variant="secondary"
          className="space-y-2.5 rounded-xl border border-dashed border-border p-3.5"
        >
          <div className="flex items-center gap-2 text-[12.5px] font-medium text-foreground">
            <UploadCloud className="size-4 shrink-0 text-accent" />
            <span className="truncate">拖入安装包至「{dropCategoryLabel}」</span>
          </div>
          <Button
            size="sm"
            variant="secondary"
            fullWidth
            onPress={onCreateCategory}
            className="[&_svg]:size-3.5"
          >
            <FolderPlus />
            新建分类文件夹
          </Button>
        </Surface>
      </div>
    </Card>
  );
}
