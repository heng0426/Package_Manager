import type React from "react";
import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { FolderArchive, MoreHorizontal, Play } from "lucide-react";
import { Checkbox } from "@/components/liquid-glass/controls/Checkbox";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from "@/components/liquid-glass/glass-button-group";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { useVirtualWindow } from "../hooks/useVirtualWindow";
import { formatSize, kindLabel } from "../lib/format";
import type { PackageItem, PackageOverride } from "../types";
import { PackageIcon } from "./PackageIcon";
import {
  buildPackageMenuItems,
  type PackageActionHandlers,
} from "./PackageMenuItems";

const MIN_CARD_WIDTH = 236;
const GRID_GAP = 14;
const CARD_HEIGHT = 128;
const ROW_STRIDE = CARD_HEIGHT + GRID_GAP;

interface PackageGridProps extends PackageActionHandlers {
  packages: PackageItem[];
  selectedIds: Set<string>;
  overrides: Record<string, PackageOverride>;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  onToggleSelect: (id: string, shiftKey: boolean) => void;
  onQuickAction: (pkg: PackageItem) => void;
  onContextMenu: (e: React.MouseEvent, pkg: PackageItem) => void;
}

interface PackageCardProps {
  pkg: PackageItem;
  selected: boolean;
  silentArgs: string;
  onToggleSelect: (id: string, shiftKey: boolean) => void;
  onQuickAction: (pkg: PackageItem) => void;
  onContextMenu: (e: React.MouseEvent, pkg: PackageItem) => void;
  menuActionsRef: React.RefObject<PackageActionHandlers>;
}

const PackageCard = memo(function PackageCard({
  pkg,
  selected,
  silentArgs,
  onToggleSelect,
  onQuickAction,
  onContextMenu,
  menuActionsRef,
}: PackageCardProps) {
  const [hovered, setHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [closingMenu, setClosingMenu] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const showActions = hovered || menuOpen;
  const mountActions = showActions || closingMenu;
  const hasSilent = Boolean(silentArgs);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={(e) => onToggleSelect(pkg.id, e.shiftKey)}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onQuickAction(pkg);
      }}
      onContextMenu={(e) => onContextMenu(e, pkg)}
      className={`ios-card group relative flex h-[128px] cursor-pointer flex-col justify-between rounded-[16px] p-3.5 ${
        selected ? "ios-card-selected" : ""
      }`}
    >
      {/* Top Row: Icon + Title + Selection */}
      <div className="flex items-start gap-3">
        <PackageIcon iconKey={pkg.iconKey} kind={pkg.kind} size="md" />

        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex items-center justify-between gap-2">
            <div
              title={pkg.fileName}
              className="line-clamp-1 text-[14px] font-semibold leading-snug tracking-[-0.01em] text-[var(--text-primary)]"
            >
              {pkg.displayName}
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className="flex h-[18px] w-[18px] shrink-0 items-center justify-center"
            >
              <Checkbox
                size="sm"
                shape="circle"
                color="#007AFF"
                label=""
                checked={selected}
                onChange={() => onToggleSelect(pkg.id, false)}
              />
            </div>
          </div>

          {/* Version & Category */}
          <div className="mt-1 flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
            {pkg.version && (
              <span className="max-w-[100px] truncate tabular-nums">
                {pkg.version}
              </span>
            )}
            <span className="truncate text-[var(--text-tertiary)]">
              {pkg.categoryName}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Meta + Hover Glass Actions */}
      <div className="border-t border-[var(--hairline)] pt-2">
        <div className="relative flex h-8 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
            <span
              className={`shrink-0 rounded-[6px] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${
                pkg.kind === "archive"
                  ? "bg-[var(--orange-soft)] text-[var(--orange)]"
                  : pkg.kind === "registry"
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)]"
              }`}
            >
              {kindLabel(pkg.extension)}
            </span>

            <span className="shrink-0 tabular-nums text-[11px] font-medium text-[var(--text-tertiary)]">
              {formatSize(pkg.sizeBytes)}
            </span>

            {hasSilent && (
              <span
                title={`静默参数: ${silentArgs}`}
                className="shrink-0 rounded-[5px] bg-[var(--accent-soft)] px-1 py-0.5 text-[10px] font-semibold text-[var(--accent)]"
              >
                静默
              </span>
            )}
          </div>

          {pkg.installed && (
            <span
              title={
                pkg.installedVersion
                  ? `已安装 ${pkg.installedVersion}`
                  : "当前系统已安装"
              }
              className={`flex shrink-0 items-center gap-1 rounded-full bg-[var(--green-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--green)] transition-opacity duration-150 ${
                showActions ? "pointer-events-none opacity-0" : "opacity-100"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--green)]" />
              已装
            </span>
          )}

          {mountActions && (
            <div
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className={`absolute right-0 flex items-center transition-opacity duration-150 ${
                showActions
                  ? "pointer-events-auto opacity-100"
                  : "pointer-events-none opacity-0"
              }`}
            >
              <GlassDropdownMenu
                open={menuOpen}
                onOpenChange={(next) => {
                  setMenuOpen(next);
                  if (closeTimerRef.current !== null) {
                    window.clearTimeout(closeTimerRef.current);
                    closeTimerRef.current = null;
                  }
                  if (next) {
                    setClosingMenu(false);
                  } else {
                    setClosingMenu(true);
                    closeTimerRef.current = window.setTimeout(() => {
                      closeTimerRef.current = null;
                      setClosingMenu(false);
                    }, 260);
                  }
                }}
              >
                <GlassButtonGroup
                  size="sm"
                  material="clear"
                  aria-label={`${pkg.displayName} 操作`}
                >
                  <GlassButtonGroupItem
                    onClick={() => onQuickAction(pkg)}
                    className="px-2.5 text-[12px]!"
                  >
                    {pkg.kind === "archive" ? (
                      <>
                        <FolderArchive />
                        <span>打开</span>
                      </>
                    ) : (
                      <>
                        <Play fill="currentColor" />
                        <span>安装</span>
                      </>
                    )}
                  </GlassButtonGroupItem>
                  <GlassButtonGroupSeparator />
                  <GlassDropdownMenuTrigger asChild>
                    <GlassButtonGroupItem
                      aria-label="更多操作"
                      className="px-2"
                    >
                      <MoreHorizontal />
                    </GlassButtonGroupItem>
                  </GlassDropdownMenuTrigger>
                </GlassButtonGroup>
                <GlassDropdownMenuContent align="end" className="min-w-52">
                  {buildPackageMenuItems(pkg, menuActionsRef.current)}
                </GlassDropdownMenuContent>
              </GlassDropdownMenu>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export function PackageGrid({
  packages,
  selectedIds,
  overrides,
  scrollContainerRef,
  onToggleSelect,
  onQuickAction,
  onContextMenu,
  ...menuActions
}: PackageGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(4);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateCols = () => {
      const width = el.clientWidth;
      if (width <= 0) return;
      const next = Math.max(
        1,
        Math.floor((width + GRID_GAP) / (MIN_CARD_WIDTH + GRID_GAP)),
      );
      setColumns((prev) => (prev === next ? prev : next));
    };
    updateCols();
    const ro = new ResizeObserver(updateCols);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const totalRows = Math.ceil(packages.length / columns);
  const { startRow, endRow, topPadding, bottomPadding } = useVirtualWindow({
    scrollContainerRef,
    contentRef: containerRef,
    totalRows,
    rowHeight: ROW_STRIDE,
    overscan: 2,
    enabled: packages.length > columns * 6,
  });

  const visibleSlice = packages.slice(startRow * columns, endRow * columns);

  const callbacksRef = useRef({
    onToggleSelect,
    onQuickAction,
    onContextMenu,
  });
  callbacksRef.current = { onToggleSelect, onQuickAction, onContextMenu };

  const menuActionsRef = useRef<PackageActionHandlers>(menuActions);
  menuActionsRef.current = menuActions;

  const stableToggleSelect = useCallback((id: string, shiftKey: boolean) => {
    callbacksRef.current.onToggleSelect(id, shiftKey);
  }, []);

  const stableQuickAction = useCallback((pkg: PackageItem) => {
    callbacksRef.current.onQuickAction(pkg);
  }, []);

  const stableContextMenu = useCallback(
    (e: React.MouseEvent, pkg: PackageItem) => {
      callbacksRef.current.onContextMenu(e, pkg);
    },
    [],
  );

  return (
    <div ref={containerRef} className="pb-24">
      {topPadding > 0 && <div style={{ height: topPadding }} aria-hidden />}
      <div
        className="grid gap-3.5"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        }}
      >
        {visibleSlice.map((pkg) => (
          <PackageCard
            key={pkg.id}
            pkg={pkg}
            selected={selectedIds.has(pkg.id)}
            silentArgs={overrides[pkg.id]?.silentArgs?.trim() ?? ""}
            onToggleSelect={stableToggleSelect}
            onQuickAction={stableQuickAction}
            onContextMenu={stableContextMenu}
            menuActionsRef={menuActionsRef}
          />
        ))}
      </div>
      {bottomPadding > 0 && (
        <div style={{ height: bottomPadding }} aria-hidden />
      )}
    </div>
  );
}
