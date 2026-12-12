import type React from "react";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { FolderArchive, MoreHorizontal, Play } from "lucide-react";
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
import { formatSize, kindLabel } from "../lib/format";
import type { PackageItem, PackageOverride } from "../types";
import { PackageCheckbox } from "./PackageCheckbox";
import { PackageIcon } from "./PackageIcon";
import {
  PackageMenuItems,
  type PackageActionHandlers,
} from "./PackageMenuItems";

interface PackageGridProps extends PackageActionHandlers {
  packages: PackageItem[];
  selectedIds: Set<string>;
  overrides: Record<string, PackageOverride>;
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

  const showActions = hovered || menuOpen;
  const glassActive = showActions || settling;
  const hasSilent = Boolean(silentArgs);

  return (
    <div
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
      onClick={(e) => onToggleSelect(pkg.id, e.shiftKey)}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onQuickAction(pkg);
      }}
      onContextMenu={(e) => onContextMenu(e, pkg)}
      className={`ios-card group relative flex cursor-pointer flex-col rounded-[16px] p-3.5 ${
        selected ? "ios-card-selected" : ""
      }`}
    >
      {/* Top Row: Icon + Title + Selection */}
      <div className="flex items-start gap-3">
        <PackageIcon iconKey={pkg.iconKey} kind={pkg.kind} size="md" />

        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex items-start justify-between gap-2">
            <div
              title={pkg.fileName}
              className="line-clamp-1 text-[14px] font-semibold leading-snug tracking-[-0.01em] text-[var(--text-primary)]"
            >
              {pkg.displayName}
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className={`mt-0.5 shrink-0 transition-opacity ${
                selected ? "opacity-100" : "opacity-55 group-hover:opacity-100"
              }`}
            >
              <PackageCheckbox
                checked={selected}
                live={glassActive}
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

      {/* Bottom Meta + Lazy Glass Hover Actions */}
      <div className="mt-3 border-t border-[var(--hairline)] pt-2">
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

          {glassActive && (
            <div
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className={`absolute right-0 flex items-center transition-opacity duration-150 ${
                showActions
                  ? "pointer-events-auto opacity-100"
                  : "pointer-events-none opacity-0"
              }`}
            >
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
                  <GlassMenuTrigger asChild>
                    <GlassButtonGroupItem
                      aria-label="更多操作"
                      className="px-2"
                    >
                      <MoreHorizontal />
                    </GlassButtonGroupItem>
                  </GlassMenuTrigger>
                </GlassButtonGroup>
                <GlassMenuContent align="end" className="min-w-52">
                  <PackageMenuItems pkg={pkg} {...menuActionsRef.current} />
                </GlassMenuContent>
              </GlassMenu>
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
  onToggleSelect,
  onQuickAction,
  onContextMenu,
  ...menuActions
}: PackageGridProps) {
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
    <div className="grid grid-cols-[repeat(auto-fill,minmax(236px,1fr))] gap-3.5 pb-24">
      {packages.map((pkg) => (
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
  );
}
