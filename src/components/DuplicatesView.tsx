import { CheckCircle2, FolderOpen, Trash2 } from "lucide-react";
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
            className="overflow-hidden rounded-[16px] border border-[var(--hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]"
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

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onRevealItem(pkg)}
                        title="在资源管理器中显示"
                        className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <FolderOpen size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onTrashItem(pkg)}
                        className={`flex h-8 items-center gap-1.5 rounded-[10px] px-3 text-[12px] font-semibold transition-colors ${
                          isRecommended
                            ? "bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] hover:bg-[var(--red-soft)] hover:text-[var(--red)]"
                            : "bg-[var(--red-soft)] text-[var(--red)] hover:bg-[var(--red)] hover:text-white"
                        }`}
                      >
                        <Trash2 size={13} />
                        <span>移入回收站</span>
                      </button>
                    </div>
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
