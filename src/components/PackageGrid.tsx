import type React from "react";
import { Check, FolderArchive, MoreHorizontal, Play } from "lucide-react";
import { formatSize, kindLabel } from "../lib/format";
import type { PackageItem, PackageOverride } from "../types";
import { PackageIcon } from "./PackageIcon";

interface PackageGridProps {
  packages: PackageItem[];
  selectedIds: Set<string>;
  overrides: Record<string, PackageOverride>;
  onToggleSelect: (id: string, shiftKey: boolean) => void;
  onQuickAction: (pkg: PackageItem) => void;
  onContextMenu: (e: React.MouseEvent, pkg: PackageItem) => void;
}

export function PackageGrid({
  packages,
  selectedIds,
  overrides,
  onToggleSelect,
  onQuickAction,
  onContextMenu,
}: PackageGridProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(236px,1fr))] gap-3.5 pb-24">
      {packages.map((pkg) => {
        const selected = selectedIds.has(pkg.id);
        const ov = overrides[pkg.id];
        const hasSilent = Boolean(ov?.silentArgs?.trim());

        return (
          <div
            key={pkg.id}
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
            {/* Top Row: Icon + Title + Selection / Installed */}
            <div className="flex items-start gap-3">
              <PackageIcon iconKey={pkg.iconKey} kind={pkg.kind} size="md" />

              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-start justify-between gap-1.5">
                  <div
                    title={pkg.fileName}
                    className="line-clamp-1 text-[14px] font-semibold leading-snug tracking-[-0.01em] text-[var(--text-primary)]"
                  >
                    {pkg.displayName}
                  </div>

                  {/* Selection Indicator */}
                  <div
                    className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-all ${
                      selected
                        ? "scale-100 border-[var(--accent)] bg-[var(--accent)] text-white"
                        : "border-[var(--border)] bg-transparent opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    {selected && <Check size={11} strokeWidth={3} />}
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

            {/* Bottom Meta + Hover Actions */}
            <div className="mt-3 border-t border-[var(--hairline)] pt-2.5">
              <div className="relative flex h-6 items-center justify-between gap-2">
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
                      title={`静默参数: ${ov.silentArgs}`}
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
                    className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--green-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--green)] transition-opacity duration-150 group-hover:pointer-events-none group-hover:opacity-0"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--green)]" />
                    已装
                  </span>
                )}

                <div className="pointer-events-none absolute right-0 flex items-center gap-1 rounded-full bg-transparent pl-1.5 opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickAction(pkg);
                    }}
                    className="flex h-6 items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    {pkg.kind === "archive" ? (
                      <>
                        <FolderArchive size={11} />
                        <span>打开</span>
                      </>
                    ) : (
                      <>
                        <Play size={10} fill="currentColor" />
                        <span>安装</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onContextMenu(e, pkg);
                    }}
                    aria-label="更多操作"
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <MoreHorizontal size={13} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
