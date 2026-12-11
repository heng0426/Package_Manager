import { CheckCircle2, FolderOpen, Trash2 } from "lucide-react";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from "@/components/liquid-glass/glass-button-group";
import { formatDate, formatSize, kindLabel } from "../lib/format";
import type { DuplicateGroup, PackageItem } from "../types";
import { PackageIcon } from "./PackageIcon";

interface DuplicatesViewProps {
  groups: DuplicateGroup[];
  packageMap: Map<string, PackageItem>;
  onTrashItem: (pkg: PackageItem) => void;
  onRevealItem: (pkg: PackageItem) => void;
}

export function DuplicatesView({
  groups,
  packageMap,
  onTrashItem,
  onRevealItem,
}: DuplicatesViewProps) {
  if (groups.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-[var(--text-tertiary)]">
        <CheckCircle2 size={34} strokeWidth={1.6} className="text-[var(--green)]" />
        <span className="text-[14px] font-medium text-[var(--text-secondary)]">
          仓库整洁，未发现重复安装包
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-16">
      {groups.map((group) => {
        const items = group.itemIds
          .map((id) => packageMap.get(id))
          .filter((p): p is PackageItem => Boolean(p));
        if (items.length < 2) return null;

        return (
          <section
            key={group.key}
            className="ios-card overflow-hidden rounded-[16px]"
          >
            <div className="flex items-center justify-between border-b border-[var(--hairline)] px-4 py-2.5">
              <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                {group.displayName}
              </span>
              <span className="tabular-nums text-[12px] text-[var(--text-tertiary)]">
                {items.length} 个文件
              </span>
            </div>

            <div>
              {items.map((pkg, idx) => {
                const isRecommended = idx === 0;
                return (
                  <div
                    key={pkg.id}
                    className={`flex items-center gap-3 px-4 py-3 ${
                      idx > 0 ? "border-t border-[var(--hairline)]" : ""
                    }`}
                  >
                    <PackageIcon iconKey={pkg.iconKey} kind={pkg.kind} size="sm" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                          {pkg.fileName}
                        </span>
                        {isRecommended && (
                          <span className="shrink-0 rounded-full bg-[var(--green-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--green)]">
                            推荐保留
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-3 text-[11.5px] text-[var(--text-tertiary)]">
                        <span>{pkg.categoryName}</span>
                        <span>{kindLabel(pkg.extension)}</span>
                        <span className="tabular-nums">{formatSize(pkg.sizeBytes)}</span>
                        <span className="tabular-nums">{formatDate(pkg.modifiedAt)}</span>
                      </div>
                    </div>

                    <GlassButtonGroup
                      size="sm"
                      material="clear"
                      aria-label={`${pkg.fileName} 操作`}
                    >
                      <GlassButtonGroupItem
                        onClick={() => onRevealItem(pkg)}
                        title="在资源管理器中显示"
                        aria-label="在资源管理器中显示"
                        className="px-2.5"
                      >
                        <FolderOpen />
                      </GlassButtonGroupItem>
                      <GlassButtonGroupSeparator />
                      <GlassButtonGroupItem
                        onClick={() => onTrashItem(pkg)}
                        className="text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                      >
                        <Trash2 />
                        <span>移入回收站</span>
                      </GlassButtonGroupItem>
                    </GlassButtonGroup>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
