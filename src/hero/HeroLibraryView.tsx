import type React from "react";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowUpDown,
  CheckSquare,
  Filter,
  FolderArchive,
  FolderInput,
  FolderOpen,
  FolderPlus,
  LayoutGrid,
  List,
  MoreHorizontal,
  PanelRight,
  Pencil,
  Play,
  Shield,
  SlidersHorizontal,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import {
  Button,
  Card,
  Checkbox,
  Chip,
  Dropdown,
  Kbd,
  SearchField,
  Separator,
  Surface,
  Tabs,
  Tooltip,
} from "@heroui/react";
import { useVirtualWindow } from "@/hooks/useVirtualWindow";
import { formatSize, kindLabel } from "@/lib/format";
import type {
  ArchiveAction,
  CategoryInfo,
  DeployProfile,
  PackageItem,
  PackageKind,
  PackageOverride,
  SortKey,
  ViewMode,
} from "@/types";
import type { HeroPackageActions } from "./HeroContextMenu";
import { HeroInspectorPanel } from "./HeroInspectorPanel";
import { HeroPackageIcon } from "./HeroPrimitives";
import { HeroSelect } from "./HeroSelect";

type KindFilter = "all" | PackageKind;

const ROW_HEIGHT = 52;
const MIN_GRID_CARD_W = 248;
const GRID_GAP = 12;
const GRID_CARD_H = 122;
const GRID_STRIDE = GRID_CARD_H + GRID_GAP;

interface HeroLibraryViewProps extends HeroPackageActions {
  packages: PackageItem[];
  allPackagesCount: number;
  installedCount: number;
  totalSizeBytes: number;
  selectedIds: Set<string>;
  focusedId: string | null;
  overrides: Record<string, PackageOverride>;
  defaultArchiveAction: ArchiveAction;
  portableExtractRoot: string;
  profiles: DeployProfile[];
  categories: CategoryInfo[];
  dropCategoryLabel: string;
  search: string;
  onSearchChange: (val: string) => void;
  sortKey: SortKey;
  onSortKeyChange: (val: SortKey) => void;
  viewMode: ViewMode;
  onViewModeChange: (val: ViewMode) => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  onFocusPackage: (id: string | null) => void;
  onToggleSelect: (id: string, shiftKey: boolean) => void;
  onSelectAll: (ids: string[]) => void;
  onClearSelection: () => void;
  onQuickAction: (pkg: PackageItem) => void;
  onContextMenu: (e: React.MouseEvent, pkg: PackageItem) => void;
  onSaveOverride: (pkgId: string, ov: PackageOverride | null) => void;
  onBatchAddToProfile: (ids: string[]) => void;
  onBatchTrash: (ids: string[]) => void;
  onStartBatchQueue: (ids: string[], mode: "sequential" | "parallel") => void;
  onOpenProfile: (profileId: string) => void;
  onCreateProfile: () => void;
  onCreateCategory: () => void;
}

function PackageRowDropdown({
  pkg,
  actionsRef,
}: {
  pkg: PackageItem;
  actionsRef: React.RefObject<HeroPackageActions>;
}) {
  return (
    <Dropdown>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={`${pkg.displayName} 更多操作`}
        className="size-7 min-w-7 text-muted hover:text-foreground [&_svg]:size-3.5"
      >
        <MoreHorizontal />
      </Button>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu
          aria-label="软件操作"
          onAction={(key) => {
            const act = actionsRef.current;
            if (key === "launch") act.onLaunch(pkg, false);
            else if (key === "admin") act.onLaunch(pkg, true);
            else if (key === "extract") act.onExtract(pkg);
            else if (key === "inspect") act.onInspect(pkg);
            else if (key === "profile") act.onAddToProfile(pkg);
            else if (key === "move") act.onMove(pkg);
            else if (key === "rename") act.onRename(pkg);
            else if (key === "reveal") act.onReveal(pkg);
            else if (key === "trash") act.onTrash(pkg);
          }}
        >
          <Dropdown.Section>
            <Dropdown.Item id="launch" textValue="打开">
              <Play className="size-3.5 text-muted" />
              <span>{pkg.kind === "archive" ? "系统默认打开" : "打开安装"}</span>
            </Dropdown.Item>
            {pkg.kind === "installer" && (
              <Dropdown.Item id="admin" textValue="以管理员身份运行">
                <Shield className="size-3.5 text-muted" />
                <span>以管理员身份运行</span>
              </Dropdown.Item>
            )}
            {pkg.kind === "archive" && (
              <Dropdown.Item id="extract" textValue="解压到便携目录">
                <FolderArchive className="size-3.5 text-muted" />
                <span>解压到便携目录</span>
              </Dropdown.Item>
            )}
          </Dropdown.Section>
          <Separator className="my-1" />
          <Dropdown.Section>
            <Dropdown.Item id="inspect" textValue="启动与静默参数">
              <SlidersHorizontal className="size-3.5 text-muted" />
              <span>启动与静默参数</span>
            </Dropdown.Item>
            <Dropdown.Item id="profile" textValue="加入装机方案">
              <FolderPlus className="size-3.5 text-muted" />
              <span>加入装机方案</span>
            </Dropdown.Item>
          </Dropdown.Section>
          <Separator className="my-1" />
          <Dropdown.Section>
            <Dropdown.Item id="move" textValue="移动到分类">
              <FolderInput className="size-3.5 text-muted" />
              <span>移动到分类</span>
            </Dropdown.Item>
            <Dropdown.Item id="rename" textValue="重命名">
              <Pencil className="size-3.5 text-muted" />
              <span>重命名</span>
            </Dropdown.Item>
            <Dropdown.Item id="reveal" textValue="在资源管理器中显示">
              <FolderOpen className="size-3.5 text-muted" />
              <span>在资源管理器中显示</span>
            </Dropdown.Item>
          </Dropdown.Section>
          <Separator className="my-1" />
          <Dropdown.Section>
            <Dropdown.Item
              id="trash"
              variant="danger"
              textValue="移入回收站"
              className="text-danger data-[focused=true]:bg-danger-soft data-[hovered=true]:bg-danger-soft"
            >
              <Trash2 className="size-3.5 text-danger" />
              <span>移入回收站</span>
            </Dropdown.Item>
          </Dropdown.Section>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

const HeroTableRow = memo(function HeroTableRow({
  pkg,
  selected,
  focused,
  silentArgs,
  runAsAdmin,
  onFocus,
  onToggleSelect,
  onQuickAction,
  onContextMenu,
  actionsRef,
}: {
  pkg: PackageItem;
  selected: boolean;
  focused: boolean;
  silentArgs: string;
  runAsAdmin: boolean;
  onFocus: (id: string) => void;
  onToggleSelect: (id: string, shiftKey: boolean) => void;
  onQuickAction: (pkg: PackageItem) => void;
  onContextMenu: (e: React.MouseEvent, pkg: PackageItem) => void;
  actionsRef: React.RefObject<HeroPackageActions>;
}) {
  return (
    <div
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) {
          onToggleSelect(pkg.id, e.shiftKey);
        } else {
          onFocus(pkg.id);
        }
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onQuickAction(pkg);
      }}
      onContextMenu={(e) => onContextMenu(e, pkg)}
      className={`group relative flex h-[52px] cursor-pointer items-center gap-3 border-b border-separator/80 px-3.5 transition-colors last:border-b-0 ${
        focused
          ? "bg-accent-soft/55"
          : selected
            ? "bg-accent-soft/30"
            : "hover:bg-surface-secondary/75"
      }`}
    >
      {focused && (
        <span
          aria-hidden
          className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-accent"
        />
      )}

      <div
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className="flex shrink-0 items-center"
      >
        <Checkbox
          aria-label={`勾选 ${pkg.displayName}`}
          isSelected={selected}
          onChange={() => onToggleSelect(pkg.id, false)}
        >
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
          </Checkbox.Content>
        </Checkbox>
      </div>

      <HeroPackageIcon iconKey={pkg.iconKey} kind={pkg.kind} size="sm" />

      {/* Name + Meta */}
      <div className="min-w-0 flex-1">
        <div className="flex h-5 min-w-0 flex-nowrap items-center gap-1.5 overflow-hidden whitespace-nowrap">
          <span className="truncate text-[13px] font-medium text-foreground">
            {pkg.displayName}
          </span>
          {pkg.version && (
            <span className="shrink-0 font-mono text-[11.5px] text-muted tabular-nums">
              {pkg.version}
            </span>
          )}
          {silentArgs && (
            <Chip
              size="sm"
              variant="soft"
              color="accent"
              className="h-4.5 shrink-0 font-mono text-[10px]"
            >
              {silentArgs}
            </Chip>
          )}
          {runAsAdmin && (
            <Chip
              size="sm"
              variant="soft"
              color="warning"
              className="h-4.5 shrink-0 text-[10px]"
            >
              管理员
            </Chip>
          )}
        </div>
        <div className="h-4 truncate font-mono text-[11px] text-muted">
          {pkg.fileName}
        </div>
      </div>

      {/* Category */}
      <span className="hidden w-24 shrink-0 truncate text-right text-[12px] text-muted lg:block">
        {pkg.categoryName}
      </span>

      {/* Format */}
      <div className="w-13 shrink-0 text-center">
        <Chip
          size="sm"
          variant="soft"
          color={
            pkg.kind === "archive"
              ? "warning"
              : pkg.kind === "registry"
                ? "accent"
                : "default"
          }
          className="font-mono text-[10.5px]"
        >
          {kindLabel(pkg.extension)}
        </Chip>
      </div>

      {/* Size */}
      <span className="w-20 shrink-0 text-right font-mono text-[12px] text-muted tabular-nums">
        {formatSize(pkg.sizeBytes)}
      </span>

      {/* Installed Status */}
      <div className="flex w-16 shrink-0 justify-end">
        {pkg.installed ? (
          <Chip size="sm" variant="soft" color="success" className="gap-1">
            <span className="size-1.5 rounded-full bg-success" />
            已装
          </Chip>
        ) : (
          <span className="px-1 text-[11.5px] text-muted">未装</span>
        )}
      </div>

      {/* Row Actions */}
      <div
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className="flex w-15 shrink-0 items-center justify-end gap-0.5"
      >
        <Tooltip>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={pkg.kind === "archive" ? "打开" : "安装"}
            onPress={() => onQuickAction(pkg)}
            className="size-7 min-w-7 text-muted hover:text-accent [&_svg]:size-3.5"
          >
            {pkg.kind === "archive" ? (
              <FolderArchive />
            ) : (
              <Play fill="currentColor" />
            )}
          </Button>
          <Tooltip.Content>
            {pkg.kind === "archive" ? "打开 / 解压" : "立即安装"}
          </Tooltip.Content>
        </Tooltip>

        <PackageRowDropdown pkg={pkg} actionsRef={actionsRef} />
      </div>
    </div>
  );
});

const HeroSpecCard = memo(function HeroSpecCard({
  pkg,
  selected,
  focused,
  silentArgs,
  onFocus,
  onToggleSelect,
  onQuickAction,
  onContextMenu,
  actionsRef,
}: {
  pkg: PackageItem;
  selected: boolean;
  focused: boolean;
  silentArgs: string;
  onFocus: (id: string) => void;
  onToggleSelect: (id: string, shiftKey: boolean) => void;
  onQuickAction: (pkg: PackageItem) => void;
  onContextMenu: (e: React.MouseEvent, pkg: PackageItem) => void;
  actionsRef: React.RefObject<HeroPackageActions>;
}) {
  return (
    <Card
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) {
          onToggleSelect(pkg.id, e.shiftKey);
        } else {
          onFocus(pkg.id);
        }
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onQuickAction(pkg);
      }}
      onContextMenu={(e) => onContextMenu(e, pkg)}
      className={`group flex h-[122px] cursor-pointer flex-col justify-between p-3.5 transition-all ${
        focused
          ? "ring-2 ring-accent"
          : selected
            ? "ring-1 ring-accent/70 bg-accent-soft/20"
            : "hover:ring-1 hover:ring-border"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <HeroPackageIcon iconKey={pkg.iconKey} kind={pkg.kind} size="md" />

        <div className="min-w-0 flex-1">
          <div className="flex h-5.5 items-center justify-between gap-3">
            <span className="truncate text-[13.5px] font-semibold text-foreground">
              {pkg.displayName}
            </span>

            <div
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className="shrink-0"
            >
              <Checkbox
                aria-label={`勾选 ${pkg.displayName}`}
                isSelected={selected}
                onChange={() => onToggleSelect(pkg.id, false)}
              >
                <Checkbox.Content>
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                </Checkbox.Content>
              </Checkbox>
            </div>
          </div>

          <div className="mt-0.5 flex h-4.5 min-w-0 flex-nowrap items-center gap-1.5 overflow-hidden whitespace-nowrap text-[11.5px] text-muted">
            {pkg.version && (
              <span className="max-w-[92px] shrink-0 truncate font-mono tabular-nums">
                {pkg.version}
              </span>
            )}
            <span className="truncate">{pkg.categoryName}</span>
          </div>
        </div>
      </div>

      {/* Recessed Spec Footer (Zero-height-shift action slot) */}
      <Surface
        variant="secondary"
        className="flex h-8 items-center justify-between gap-2 rounded-xl px-2.5"
      >
        <div className="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-hidden whitespace-nowrap">
          <span className="shrink-0 font-mono text-[10.5px] font-semibold text-foreground/80">
            {kindLabel(pkg.extension)}
          </span>
          <span className="shrink-0 font-mono text-[11px] text-muted tabular-nums">
            {formatSize(pkg.sizeBytes)}
          </span>
          {silentArgs && (
            <Chip
              size="sm"
              variant="soft"
              color="accent"
              className="h-4.5 shrink-0 font-mono text-[10px]"
            >
              静默
            </Chip>
          )}
        </div>

        <div
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          className="flex shrink-0 items-center gap-1"
        >
          {pkg.installed && (
            <Chip
              size="sm"
              variant="soft"
              color="success"
              className="h-5 gap-1 group-hover:hidden"
            >
              <span className="size-1.5 rounded-full bg-success" />
              已装
            </Chip>
          )}

          <div className="hidden items-center gap-0.5 group-hover:flex">
            <Button
              size="sm"
              variant="secondary"
              onPress={() => onQuickAction(pkg)}
              className="h-6 px-2 text-[11px] [&_svg]:size-3"
            >
              {pkg.kind === "archive" ? (
                <FolderArchive />
              ) : (
                <Play fill="currentColor" />
              )}
              {pkg.kind === "archive" ? "打开" : "安装"}
            </Button>
            <PackageRowDropdown pkg={pkg} actionsRef={actionsRef} />
          </div>
        </div>
      </Surface>
    </Card>
  );
});

export function HeroLibraryView(props: HeroLibraryViewProps) {
  const {
    packages,
    allPackagesCount,
    installedCount,
    totalSizeBytes,
    selectedIds,
    focusedId,
    overrides,
    defaultArchiveAction,
    portableExtractRoot,
    profiles,
    categories,
    dropCategoryLabel,
    search,
    onSearchChange,
    sortKey,
    onSortKeyChange,
    viewMode,
    onViewModeChange,
    inspectorOpen,
    onToggleInspector,
    onFocusPackage,
    onToggleSelect,
    onSelectAll,
    onClearSelection,
    onQuickAction,
    onContextMenu,
    onSaveOverride,
    onBatchAddToProfile,
    onBatchTrash,
    onStartBatchQueue,
    onOpenProfile,
    onCreateProfile,
    onCreateCategory,
    ...actions
  } = props;

  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [gridCols, setGridCols] = useState(3);

  const actionsRef = useRef<HeroPackageActions>(actions);
  actionsRef.current = actions;

  const filteredPackages = useMemo(() => {
    if (kindFilter === "all") return packages;
    return packages.filter((p) => p.kind === kindFilter);
  }, [packages, kindFilter]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const input = searchWrapRef.current?.querySelector("input");
        input?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const el = contentRef.current;
    if (!el || viewMode !== "grid") return;
    const updateCols = () => {
      const w = el.clientWidth;
      if (w <= 0) return;
      const next = Math.max(
        1,
        Math.floor((w + GRID_GAP) / (MIN_GRID_CARD_W + GRID_GAP)),
      );
      setGridCols((prev) => (prev === next ? prev : next));
    };
    updateCols();
    const ro = new ResizeObserver(updateCols);
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewMode, inspectorOpen]);

  const listWindow = useVirtualWindow({
    scrollContainerRef: scrollRef,
    contentRef,
    totalRows: filteredPackages.length,
    rowHeight: ROW_HEIGHT,
    overscan: 6,
    enabled: viewMode === "list",
  });

  const gridTotalRows = Math.ceil(filteredPackages.length / gridCols);
  const gridWindow = useVirtualWindow({
    scrollContainerRef: scrollRef,
    contentRef,
    totalRows: gridTotalRows,
    rowHeight: GRID_STRIDE,
    overscan: 3,
    enabled: viewMode === "grid" && filteredPackages.length > gridCols * 6,
  });

  const visibleSlice =
    viewMode === "list"
      ? filteredPackages.slice(listWindow.startRow, listWindow.endRow)
      : filteredPackages.slice(
          gridWindow.startRow * gridCols,
          gridWindow.endRow * gridCols,
        );

  const focusedPkg = useMemo(
    () =>
      focusedId
        ? (filteredPackages.find((p) => p.id === focusedId) ??
          packages.find((p) => p.id === focusedId) ??
          null)
        : null,
    [focusedId, filteredPackages, packages],
  );

  const selectedPackages = useMemo(
    () => filteredPackages.filter((p) => selectedIds.has(p.id)),
    [filteredPackages, selectedIds],
  );

  const orderedSelectedIds = useMemo(
    () => selectedPackages.map((p) => p.id),
    [selectedPackages],
  );

  const allVisibleSelected =
    filteredPackages.length > 0 &&
    filteredPackages.every((p) => selectedIds.has(p.id));

  const stableFocus = useCallback(
    (id: string) => onFocusPackage(id),
    [onFocusPackage],
  );
  const stableToggle = useCallback(
    (id: string, shiftKey: boolean) => onToggleSelect(id, shiftKey),
    [onToggleSelect],
  );
  const stableQuick = useCallback(
    (pkg: PackageItem) => onQuickAction(pkg),
    [onQuickAction],
  );
  const stableCtx = useCallback(
    (e: React.MouseEvent, pkg: PackageItem) => onContextMenu(e, pkg),
    [onContextMenu],
  );

  return (
    <div className="flex h-full min-h-0 w-full gap-4 overflow-hidden">
      {/* Left Master Catalog Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Command Strip */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 pb-3">
          <div ref={searchWrapRef} className="min-w-[180px] flex-1 max-w-[320px]">
            <SearchField
              aria-label="搜索软件包"
              variant="secondary"
              value={search}
              onChange={onSearchChange}
              className="w-full"
            >
              <SearchField.Group className="h-8.5">
                <SearchField.SearchIcon />
                <SearchField.Input
                  placeholder="搜索名称、文件名、版本…"
                  className="text-xs"
                />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <HeroSelect<KindFilter>
              aria-label="按格式筛选"
              value={kindFilter}
              onValueChange={setKindFilter}
              className="w-32"
              options={[
                { value: "all", label: "全部格式", icon: <Filter /> },
                { value: "installer", label: "安装程序" },
                { value: "archive", label: "压缩包" },
                { value: "registry", label: "注册表" },
              ]}
            />

            <HeroSelect<SortKey>
              aria-label="排序方式"
              value={sortKey}
              onValueChange={onSortKeyChange}
              className="w-28"
              options={[
                { value: "name", label: "按名称", icon: <ArrowUpDown /> },
                { value: "modified", label: "按最新" },
                { value: "size", label: "按体积" },
              ]}
            />

            <Tabs
              selectedKey={viewMode}
              onSelectionChange={(key) => {
                if (key === "list" || key === "grid") onViewModeChange(key);
              }}
              className="w-auto"
            >
              <Tabs.ListContainer>
                <Tabs.List aria-label="切换视图" className="p-0.5">
                  <Tabs.Tab id="list" aria-label="表格视图" className="h-7.5 px-2.5">
                    <List className="size-3.5" />
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="grid" aria-label="卡片视图" className="h-7.5 px-2.5">
                    <LayoutGrid className="size-3.5" />
                    <Tabs.Indicator />
                  </Tabs.Tab>
                </Tabs.List>
              </Tabs.ListContainer>
            </Tabs>

            <Tooltip>
              <Button
                isIconOnly
                size="sm"
                variant={inspectorOpen ? "secondary" : "ghost"}
                aria-label={inspectorOpen ? "收起右侧检视面板" : "展开右侧检视面板"}
                onPress={onToggleInspector}
                className="size-8.5 min-w-8.5 rounded-xl [&_svg]:size-4"
              >
                <PanelRight />
              </Button>
              <Tooltip.Content className="flex items-center gap-1.5">
                <span>{inspectorOpen ? "收起检视面板" : "展开检视面板"}</span>
                <Kbd>Ctrl+K</Kbd>
              </Tooltip.Content>
            </Tooltip>
          </div>
        </div>

        {/* Main Catalog Viewport (Zero-height-shift: batch bar docks at bottom, never pushes rows down) */}
        {filteredPackages.length === 0 ? (
          <Card className="flex flex-1 items-center justify-center p-5">
            <Surface
              variant="secondary"
              className="flex w-full max-w-md flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-12 text-center"
            >
              <span className="text-[13.5px] font-medium text-foreground">
                没有匹配的软件包
              </span>
              {(search || kindFilter !== "all") && (
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={() => {
                    onSearchChange("");
                    setKindFilter("all");
                  }}
                >
                  重置筛选条件
                </Button>
              )}
            </Surface>
          </Card>
        ) : viewMode === "list" ? (
          <Card className="flex min-h-0 flex-1 flex-col overflow-hidden p-0">
            {/* Sticky Table Header */}
            <div className="flex h-9 shrink-0 items-center gap-3 border-b border-separator bg-surface-secondary/70 pl-3.5 pr-[20px] text-[11.5px] font-medium text-muted">
              <div className="flex shrink-0 items-center">
                <Checkbox
                  aria-label="全选当前列表"
                  isSelected={allVisibleSelected}
                  isIndeterminate={
                    selectedIds.size > 0 && !allVisibleSelected
                  }
                  onChange={() => {
                    if (allVisibleSelected) onClearSelection();
                    else onSelectAll(filteredPackages.map((p) => p.id));
                  }}
                >
                  <Checkbox.Content>
                    <Checkbox.Control>
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                  </Checkbox.Content>
                </Checkbox>
              </div>
              <span className="w-8 shrink-0" />
              <span className="min-w-0 flex-1">软件名称</span>
              <span className="hidden w-24 shrink-0 text-right lg:block">
                分类
              </span>
              <span className="w-13 shrink-0 text-center">格式</span>
              <span className="w-20 shrink-0 text-right">体积</span>
              <span className="w-16 shrink-0 text-right">状态</span>
              <span className="w-15 shrink-0 text-right">操作</span>
            </div>

            {/* Virtualized Table Rows */}
            <div
              ref={scrollRef}
              className="scroll-stable min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
            >
              <div ref={contentRef}>
                {listWindow.topPadding > 0 && (
                  <div style={{ height: listWindow.topPadding }} aria-hidden />
                )}
                {visibleSlice.map((pkg) => {
                  const ov = overrides[pkg.id];
                  return (
                    <HeroTableRow
                      key={pkg.id}
                      pkg={pkg}
                      selected={selectedIds.has(pkg.id)}
                      focused={focusedId === pkg.id}
                      silentArgs={ov?.silentArgs?.trim() ?? ""}
                      runAsAdmin={Boolean(ov?.runAsAdmin)}
                      onFocus={stableFocus}
                      onToggleSelect={stableToggle}
                      onQuickAction={stableQuick}
                      onContextMenu={stableCtx}
                      actionsRef={actionsRef}
                    />
                  );
                })}
                {listWindow.bottomPadding > 0 && (
                  <div
                    style={{ height: listWindow.bottomPadding }}
                    aria-hidden
                  />
                )}
              </div>
            </div>
          </Card>
        ) : (
          <div
            ref={scrollRef}
            className="scroll-stable min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-1 pt-0.5"
          >
            <div ref={contentRef} className="pb-4">
              {gridWindow.topPadding > 0 && (
                <div style={{ height: gridWindow.topPadding }} aria-hidden />
              )}
              <div
                className="grid gap-3"
                style={{
                  gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
                }}
              >
                {visibleSlice.map((pkg) => (
                  <HeroSpecCard
                    key={pkg.id}
                    pkg={pkg}
                    selected={selectedIds.has(pkg.id)}
                    focused={focusedId === pkg.id}
                    silentArgs={overrides[pkg.id]?.silentArgs?.trim() ?? ""}
                    onFocus={stableFocus}
                    onToggleSelect={stableToggle}
                    onQuickAction={stableQuick}
                    onContextMenu={stableCtx}
                    actionsRef={actionsRef}
                  />
                ))}
              </div>
              {gridWindow.bottomPadding > 0 && (
                <div
                  style={{ height: gridWindow.bottomPadding }}
                  aria-hidden
                />
              )}
            </div>
          </div>
        )}

        {/* Docked Bottom Batch Action Bar (shown when Inspector is collapsed or single item checked — avoids duplicating Batch Staging controls) */}
        {selectedIds.size > 0 && !(inspectorOpen && selectedPackages.length >= 2) && (
          <Surface
            variant="default"
            className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-accent/35 bg-surface px-3.5 py-2 shadow-(--surface-shadow)"
          >
            <div className="flex items-center gap-2">
              <Chip
                size="sm"
                variant="soft"
                color="accent"
                className="font-mono font-semibold tabular-nums"
              >
                已选 {selectedIds.size} 项
              </Chip>
              <Button
                size="sm"
                variant="ghost"
                onPress={() => {
                  if (allVisibleSelected) onClearSelection();
                  else onSelectAll(filteredPackages.map((p) => p.id));
                }}
                className="h-7 px-2 text-xs text-muted hover:text-foreground [&_svg]:size-3.5"
              >
                <CheckSquare />
                {allVisibleSelected ? "全不选" : "全选当前"}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                size="sm"
                variant="primary"
                onPress={() => {
                  onStartBatchQueue(orderedSelectedIds, "sequential");
                  onClearSelection();
                }}
                className="h-7.5 px-3 text-xs [&_svg]:size-3"
              >
                <Play fill="currentColor" />
                队列安装
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => {
                  onStartBatchQueue(orderedSelectedIds, "parallel");
                  onClearSelection();
                }}
                className="h-7.5 px-2.5 text-xs [&_svg]:size-3"
              >
                <Zap />
                同时打开
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => onBatchAddToProfile(orderedSelectedIds)}
                className="h-7.5 px-2.5 text-xs [&_svg]:size-3"
              >
                <FolderPlus />
                加入方案
              </Button>
              <Separator orientation="vertical" className="mx-0.5 h-4" />
              <Tooltip>
                <Button
                  isIconOnly
                  size="sm"
                  variant="danger-soft"
                  aria-label="批量移入回收站"
                  onPress={() => onBatchTrash(orderedSelectedIds)}
                  className="size-7.5 min-w-7.5 [&_svg]:size-3.5"
                >
                  <Trash2 />
                </Button>
                <Tooltip.Content>移入回收站</Tooltip.Content>
              </Tooltip>
              <Tooltip>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="取消选择"
                  onPress={onClearSelection}
                  className="size-7.5 min-w-7.5 text-muted hover:text-foreground [&_svg]:size-3.5"
                >
                  <X />
                </Button>
                <Tooltip.Content>取消勾选</Tooltip.Content>
              </Tooltip>
            </div>
          </Surface>
        )}
      </div>

      {/* Right Contextual Inspector Panel */}
      {inspectorOpen && (
        <aside className="h-full w-[288px] shrink-0 xl:w-[312px]">
          <HeroInspectorPanel
            focusedPkg={focusedPkg}
            selectedPackages={selectedPackages}
            overrides={overrides}
            defaultArchiveAction={defaultArchiveAction}
            portableExtractRoot={portableExtractRoot}
            profiles={profiles}
            categories={categories}
            totalCount={allPackagesCount}
            installedCount={installedCount}
            totalSizeBytes={totalSizeBytes}
            dropCategoryLabel={dropCategoryLabel}
            onClearFocus={() => onFocusPackage(null)}
            onDeselectPackage={(id) => onToggleSelect(id, false)}
            onClearSelection={onClearSelection}
            onQuickAction={onQuickAction}
            onLaunchDefault={(pkg) => actions.onLaunch(pkg, false)}
            onLaunchAdmin={(pkg) => actions.onLaunch(pkg, true)}
            onExtractPackage={actions.onExtract}
            onSaveOverride={onSaveOverride}
            onAddToProfile={onBatchAddToProfile}
            onMovePackage={actions.onMove}
            onRenamePackage={actions.onRename}
            onRevealPackage={actions.onReveal}
            onTrashPackages={onBatchTrash}
            onStartBatchQueue={onStartBatchQueue}
            onOpenProfile={onOpenProfile}
            onCreateProfile={onCreateProfile}
            onCreateCategory={onCreateCategory}
          />
        </aside>
      )}
    </div>
  );
}
