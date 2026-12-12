import type React from "react";
import { memo, useCallback, useRef, useState, type RefObject } from "react";
import { GripVertical, MoreHorizontal, Play, Trash2 } from "lucide-react";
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
import { formatDate, formatSize, kindLabel } from "../lib/format";
import type { PackageItem, PackageOverride } from "../types";
import { PackageIcon } from "./PackageIcon";
import {
  buildPackageMenuItems,
  type PackageActionHandlers,
} from "./PackageMenuItems";

const ROW_HEIGHT = 58;

interface PackageListProps extends PackageActionHandlers {
  packages: PackageItem[];
  selectedIds: Set<string>;
  overrides: Record<string, PackageOverride>;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  reorderable?: boolean;
  onReorder?: (fromIndex: number, toIndex: number) => void;
  onRemoveFromProfile?: (id: string) => void;
  onToggleSelect: (id: string, shiftKey: boolean) => void;
  onQuickAction: (pkg: PackageItem) => void;
  onContextMenu: (e: React.MouseEvent, pkg: PackageItem) => void;
}

interface PackageRowProps {
  pkg: PackageItem;
  idx: number;
  isFirst: boolean;
  isLast: boolean;
  selected: boolean;
  silentArgs: string;
  reorderable: boolean;
  isDragTarget: boolean;
  hasRemoveFromProfile: boolean;
  onDragStartIdx: (idx: number) => void;
  onDragOverIdx: (idx: number) => void;
  onDragEndIdx: () => void;
  onToggleSelect: (id: string, shiftKey: boolean) => void;
  onQuickAction: (pkg: PackageItem) => void;
  onRemoveFromProfile: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, pkg: PackageItem) => void;
  menuActionsRef: React.RefObject<PackageActionHandlers>;
}

const PackageRow = memo(function PackageRow({
  pkg,
  idx,
  isFirst,
  isLast,
  selected,
  silentArgs,
  reorderable,
  isDragTarget,
  hasRemoveFromProfile,
  onDragStartIdx,
  onDragOverIdx,
  onDragEndIdx,
  onToggleSelect,
  onQuickAction,
  onRemoveFromProfile,
  onContextMenu,
  menuActionsRef,
}: PackageRowProps) {
  const hasSilent = Boolean(silentArgs);

  return (
    <div
      draggable={reorderable}
      onDragStart={() => onDragStartIdx(idx)}
      onDragOver={(e) => {
        if (!reorderable) return;
        e.preventDefault();
        onDragOverIdx(idx);
      }}
      onDragEnd={onDragEndIdx}
      onClick={(e) => onToggleSelect(pkg.id, e.shiftKey)}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onQuickAction(pkg);
      }}
      onContextMenu={(e) => onContextMenu(e, pkg)}
      className={`group flex h-[58px] cursor-pointer items-center gap-3 px-4 transition-colors ${
        isFirst ? "rounded-t-[16px]" : "border-t border-[var(--hairline)]"
      } ${isLast ? "rounded-b-[16px]" : ""} ${
        selected
          ? "bg-[var(--accent-soft)]"
          : "hover:bg-[var(--bg-surface-hover)]"
      } ${isDragTarget ? "ring-2 ring-inset ring-[var(--accent)]" : ""}`}
    >
      {reorderable && (
        <div className="flex items-center gap-1.5 text-[var(--text-tertiary)]">
          <GripVertical size={14} className="cursor-grab" />
          <span className="w-4 text-center tabular-nums text-[11px] font-semibold">
            {idx + 1}
          </span>
        </div>
      )}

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

      <PackageIcon iconKey={pkg.iconKey} kind={pkg.kind} size="sm" />

      {/* Name + Filename */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[13.5px] font-semibold text-[var(--text-primary)]">
            {pkg.displayName}
          </span>
          {pkg.version && (
            <span className="shrink-0 tabular-nums text-[12px] text-[var(--text-secondary)]">
              {pkg.version}
            </span>
          )}
          {hasSilent && (
            <span className="shrink-0 rounded-[5px] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
              {silentArgs}
            </span>
          )}
        </div>
        <div className="truncate text-[11.5px] text-[var(--text-tertiary)]">
          {pkg.fileName}
        </div>
      </div>

      {/* Category */}
      <span className="hidden w-24 shrink-0 truncate text-right text-[12px] text-[var(--text-secondary)] lg:block">
        {pkg.categoryName}
      </span>

      {/* Kind Badge */}
      <span
        className={`w-12 shrink-0 rounded-[6px] py-0.5 text-center text-[10px] font-semibold ${
          pkg.kind === "archive"
            ? "bg-[var(--orange-soft)] text-[var(--orange)]"
            : pkg.kind === "registry"
              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
              : "bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)]"
        }`}
      >
        {kindLabel(pkg.extension)}
      </span>

      {/* Size & Date */}
      <span className="w-20 shrink-0 text-right tabular-nums text-[12px] text-[var(--text-secondary)]">
        {formatSize(pkg.sizeBytes)}
      </span>
      <span className="hidden w-24 shrink-0 text-right tabular-nums text-[12px] text-[var(--text-tertiary)] xl:block">
        {formatDate(pkg.modifiedAt)}
      </span>

      {/* Installed Status */}
      <div className="w-16 shrink-0 text-right">
        {pkg.installed ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--green-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--green)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--green)]" />
            已装
          </span>
        ) : (
          <span className="text-[11px] text-[var(--text-tertiary)]">未装</span>
        )}
      </div>

      {/* Actions */}
      <div
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className="shrink-0"
      >
        {hasRemoveFromProfile ? (
          <GlassButtonGroup
            size="sm"
            material="clear"
            aria-label={`${pkg.displayName} 操作`}
          >
            <GlassButtonGroupItem
              onClick={() => onQuickAction(pkg)}
              title={pkg.kind === "archive" ? "打开" : "安装"}
              aria-label={pkg.kind === "archive" ? "打开" : "安装"}
              className="px-2"
            >
              <Play fill="currentColor" />
            </GlassButtonGroupItem>
            <GlassButtonGroupSeparator />
            <GlassButtonGroupItem
              onClick={() => onRemoveFromProfile(pkg.id)}
              title="移出此方案"
              aria-label="移出此方案"
              className="px-2 text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
            >
              <Trash2 />
            </GlassButtonGroupItem>
          </GlassButtonGroup>
        ) : (
          <GlassDropdownMenu>
            <GlassButtonGroup
              size="sm"
              material="clear"
              aria-label={`${pkg.displayName} 操作`}
            >
              <GlassButtonGroupItem
                onClick={() => onQuickAction(pkg)}
                title={pkg.kind === "archive" ? "打开" : "安装"}
                aria-label={pkg.kind === "archive" ? "打开" : "安装"}
                className="px-2"
              >
                <Play fill="currentColor" />
              </GlassButtonGroupItem>
              <GlassButtonGroupSeparator />
              <GlassDropdownMenuTrigger asChild>
                <GlassButtonGroupItem aria-label="更多操作" className="px-2">
                  <MoreHorizontal />
                </GlassButtonGroupItem>
              </GlassDropdownMenuTrigger>
            </GlassButtonGroup>
            <GlassDropdownMenuContent align="end" className="min-w-52">
              {buildPackageMenuItems(pkg, menuActionsRef.current)}
            </GlassDropdownMenuContent>
          </GlassDropdownMenu>
        )}
      </div>
    </div>
  );
});

export function PackageList({
  packages,
  selectedIds,
  overrides,
  scrollContainerRef,
  reorderable = false,
  onReorder,
  onRemoveFromProfile,
  onToggleSelect,
  onQuickAction,
  onContextMenu,
  ...menuActions
}: PackageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const dragStateRef = useRef({ dragIdx, overIdx, reorderable });
  dragStateRef.current = { dragIdx, overIdx, reorderable };

  const { startRow, endRow, topPadding, bottomPadding } = useVirtualWindow({
    scrollContainerRef,
    contentRef: containerRef,
    totalRows: packages.length,
    rowHeight: ROW_HEIGHT,
    overscan: 4,
    enabled: !reorderable,
  });

  const visibleSlice = packages.slice(startRow, endRow);

  const callbacksRef = useRef({
    onReorder,
    onRemoveFromProfile,
    onToggleSelect,
    onQuickAction,
    onContextMenu,
  });
  callbacksRef.current = {
    onReorder,
    onRemoveFromProfile,
    onToggleSelect,
    onQuickAction,
    onContextMenu,
  };

  const menuActionsRef = useRef<PackageActionHandlers>(menuActions);
  menuActionsRef.current = menuActions;

  const handleDragStartIdx = useCallback((idx: number) => {
    setDragIdx(idx);
  }, []);

  const handleDragOverIdx = useCallback((idx: number) => {
    setOverIdx((prev) => (prev === idx ? prev : idx));
  }, []);

  const handleDragEndIdx = useCallback(() => {
    const { dragIdx: from, overIdx: to, reorderable: canReorder } =
      dragStateRef.current;
    if (canReorder && from !== null && to !== null && from !== to) {
      callbacksRef.current.onReorder?.(from, to);
    }
    setDragIdx(null);
    setOverIdx(null);
  }, []);

  const stableToggleSelect = useCallback((id: string, shiftKey: boolean) => {
    callbacksRef.current.onToggleSelect(id, shiftKey);
  }, []);

  const stableQuickAction = useCallback((pkg: PackageItem) => {
    callbacksRef.current.onQuickAction(pkg);
  }, []);

  const stableRemoveFromProfile = useCallback((id: string) => {
    callbacksRef.current.onRemoveFromProfile?.(id);
  }, []);

  const stableContextMenu = useCallback(
    (e: React.MouseEvent, pkg: PackageItem) => {
      callbacksRef.current.onContextMenu(e, pkg);
    },
    [],
  );

  return (
    <div
      ref={containerRef}
      className="mb-24 rounded-[16px] border border-[var(--hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] backdrop-blur-md"
    >
      {topPadding > 0 && <div style={{ height: topPadding }} aria-hidden />}
      {visibleSlice.map((pkg, localIdx) => {
        const idx = startRow + localIdx;
        return (
          <PackageRow
            key={pkg.id}
            pkg={pkg}
            idx={idx}
            isFirst={idx === 0}
            isLast={idx === packages.length - 1}
            selected={selectedIds.has(pkg.id)}
            silentArgs={overrides[pkg.id]?.silentArgs?.trim() ?? ""}
            reorderable={reorderable}
            isDragTarget={overIdx === idx && dragIdx !== idx}
            hasRemoveFromProfile={Boolean(onRemoveFromProfile)}
            onDragStartIdx={handleDragStartIdx}
            onDragOverIdx={handleDragOverIdx}
            onDragEndIdx={handleDragEndIdx}
            onToggleSelect={stableToggleSelect}
            onQuickAction={stableQuickAction}
            onRemoveFromProfile={stableRemoveFromProfile}
            onContextMenu={stableContextMenu}
            menuActionsRef={menuActionsRef}
          />
        );
      })}
      {bottomPadding > 0 && (
        <div style={{ height: bottomPadding }} aria-hidden />
      )}
    </div>
  );
}
