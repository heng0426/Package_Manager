import type React from "react";
import { useState } from "react";
import {
  Check,
  GripVertical,
  MoreHorizontal,
  Play,
  Trash2,
} from "lucide-react";
import { formatDate, formatSize, kindLabel } from "../lib/format";
import type { PackageItem, PackageOverride } from "../types";
import { PackageIcon } from "./PackageIcon";

interface PackageListProps {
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
}: PackageListProps) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  return (
    <div className="overflow-hidden rounded-[16px] border border-[var(--hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] mb-24">
      {packages.map((pkg, idx) => {
        const selected = selectedIds.has(pkg.id);
        const ov = overrides[pkg.id];
        const hasSilent = Boolean(ov?.silentArgs?.trim());

        return (
          <div
            key={pkg.id}
            draggable={reorderable}
            onDragStart={() => setDragIdx(idx)}
            onDragOver={(e) => {
              if (!reorderable) return;
              e.preventDefault();
              setOverIdx(idx);
            }}
            onDragEnd={() => {
              if (
                reorderable &&
                dragIdx !== null &&
                overIdx !== null &&
                dragIdx !== overIdx
              ) {
                onReorder?.(dragIdx, overIdx);
              }
              setDragIdx(null);
              setOverIdx(null);
            }}
            onClick={(e) => onToggleSelect(pkg.id, e.shiftKey)}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onQuickAction(pkg);
            }}
            onContextMenu={(e) => onContextMenu(e, pkg)}
            className={`group flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors ${
              idx > 0 ? "border-t border-[var(--hairline)]" : ""
            } ${
              selected
                ? "bg-[var(--accent-soft)]"
                : "hover:bg-[var(--bg-surface-hover)]"
            } ${
              overIdx === idx && dragIdx !== idx
                ? "ring-2 ring-inset ring-[var(--accent)]"
                : ""
            }`}
          >
            {reorderable && (
              <div className="flex items-center gap-1.5 text-[var(--text-tertiary)]">
                <GripVertical size={14} className="cursor-grab" />
                <span className="w-4 text-center tabular-nums text-[11px] font-semibold">
                  {idx + 1}
                </span>
              </div>
            )}

            {/* Checkbox */}
            <div
              className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-all ${
                selected
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-transparent"
              }`}
            >
              {selected && <Check size={11} strokeWidth={3} />}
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
                    {ov.silentArgs}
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
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickAction(pkg);
                }}
                title={pkg.kind === "archive" ? "打开" : "安装"}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] opacity-0 transition-all hover:bg-[var(--accent)] hover:text-white group-hover:opacity-100"
              >
                <Play size={12} fill="currentColor" />
              </button>

              {onRemoveFromProfile ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveFromProfile(pkg.id);
                  }}
                  title="移出此方案"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-tertiary)] opacity-0 transition-all hover:bg-[var(--red-soft)] hover:text-[var(--red)] group-hover:opacity-100"
                >
                  <Trash2 size={13} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onContextMenu(e, pkg);
                  }}
                  aria-label="更多"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-primary)]"
                >
                  <MoreHorizontal size={14} />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
