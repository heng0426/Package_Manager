import type React from "react";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { GripVertical, MoreHorizontal, Play, Trash2 } from "lucide-react";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from "@/components/liquid-glass/glass-button-group";
import {
  GlassMenu,
  GlassMenuContent,
  GlassMenuTrigger,
} from "@/components/liquid-glass/glass-menu";
import { formatDate, formatSize, kindLabel } from "../lib/format";
import type { PackageItem, PackageOverride } from "../types";
import { PackageCheckbox } from "./PackageCheckbox";
import { PackageIcon } from "./PackageIcon";
import {
  PackageMenuItems,
  type PackageActionHandlers,
} from "./PackageMenuItems";

interface PackageListProps extends PackageActionHandlers {
  packages: PackageItem[];
  selectedIds: Set<string>;
  overrides: Record<string, PackageOverride>;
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

const STATIC_PILL_GROUP =
  "inline-flex h-8 items-center rounded-full border border-black/[0.08] bg-white/75 p-0.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/[0.12] dark:bg-white/[0.08]";
const STATIC_PILL_BTN =
  "inline-flex h-7 cursor-pointer items-center justify-center rounded-full px-2 text-neutral-700 dark:text-neutral-200 [&_svg]:size-3.5";

const PackageRow = memo(function PackageRow({
  pkg,
  idx,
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
  const [hovered, setHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settling, setSettling] = useState(false);
  const settleTimerRef = useRef<number | null>(null);

  const scheduleSettle = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    setSettling(true);
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      setSettling(false);
    }, 350);
  }, []);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  const glassActive = hovered || menuOpen || settling;
  const hasSilent = Boolean(silentArgs);

  return (
    <div
      draggable={reorderable}
      onMouseEnter={() => {
        if (settleTimerRef.current !== null) {
          window.clearTimeout(settleTimerRef.current);
          settleTimerRef.current = null;
        }
        setHovered(true);
      }}
      onMouseLeave={() => {
        setHovered(false);
        scheduleSettle();
      }}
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
      className={`group flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors first:rounded-t-[16px] last:rounded-b-[16px] ${
        idx > 0 ? "border-t border-[var(--hairline)]" : ""
      } ${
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
        className="shrink-0"
      >
        <PackageCheckbox
          checked={selected}
          live={glassActive}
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

      {/* Lazy Glass Actions (static twin at rest, live GlassButtonGroup on hover/open) */}
      <div
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className="shrink-0"
      >
        {glassActive ? (
          hasRemoveFromProfile ? (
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
            <GlassMenu
              open={menuOpen}
              onOpenChange={(next) => {
                setMenuOpen(next);
                if (!next) scheduleSettle();
              }}
            >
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
                <GlassMenuTrigger asChild>
                  <GlassButtonGroupItem aria-label="更多操作" className="px-2">
                    <MoreHorizontal />
                  </GlassButtonGroupItem>
                </GlassMenuTrigger>
              </GlassButtonGroup>
              <GlassMenuContent align="end" className="min-w-52">
                <PackageMenuItems pkg={pkg} {...menuActionsRef.current} />
              </GlassMenuContent>
            </GlassMenu>
          )
        ) : (
          <div className={STATIC_PILL_GROUP}>
            <button
              type="button"
              onClick={() => onQuickAction(pkg)}
              title={pkg.kind === "archive" ? "打开" : "安装"}
              aria-label={pkg.kind === "archive" ? "打开" : "安装"}
              className={STATIC_PILL_BTN}
            >
              <Play fill="currentColor" />
            </button>
            <span className="mx-0.5 h-3.5 w-px bg-black/10 dark:bg-white/15" />
            {hasRemoveFromProfile ? (
              <button
                type="button"
                onClick={() => onRemoveFromProfile(pkg.id)}
                title="移出此方案"
                aria-label="移出此方案"
                className={`${STATIC_PILL_BTN} text-rose-600 dark:text-rose-400`}
              >
                <Trash2 />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setHovered(true);
                  setMenuOpen(true);
                }}
                aria-label="更多操作"
                className={STATIC_PILL_BTN}
              >
                <MoreHorizontal />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

export function PackageList({
  packages,
  selectedIds,
  overrides,
  reorderable = false,
  onReorder,
  onRemoveFromProfile,
  onToggleSelect,
  onQuickAction,
  onContextMenu,
  ...menuActions
}: PackageListProps) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const dragStateRef = useRef({ dragIdx, overIdx, reorderable });
  dragStateRef.current = { dragIdx, overIdx, reorderable };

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
    <div className="mb-24 rounded-[16px] border border-[var(--hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
      {packages.map((pkg, idx) => (
        <PackageRow
          key={pkg.id}
          pkg={pkg}
          idx={idx}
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
      ))}
    </div>
  );
}
