import { useEffect, useRef } from "react";
import {
  ArrowUpDown,
  LayoutGrid,
  List,
  ListChecks,
  Search,
  X,
} from "lucide-react";
import type {
  InstalledFilter,
  QueueState,
  SortKey,
  ViewMode,
} from "../types";

interface ToolbarProps {
  title: string;
  count: number;
  search: string;
  onSearchChange: (val: string) => void;
  showInstalledSegment: boolean;
  installedFilter: InstalledFilter;
  onInstalledFilterChange: (val: InstalledFilter) => void;
  sortKey: SortKey;
  onSortKeyChange: (val: SortKey) => void;
  viewMode: ViewMode;
  onViewModeChange: (val: ViewMode) => void;
  showViewControls: boolean;
  queue: QueueState;
  onOpenQueue: () => void;
}

export function Toolbar({
  title,
  count,
  search,
  onSearchChange,
  showInstalledSegment,
  installedFilter,
  onInstalledFilterChange,
  sortKey,
  onSortKeyChange,
  viewMode,
  onViewModeChange,
  showViewControls,
  queue,
  onOpenQueue,
}: ToolbarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const doneCount = queue.items.filter(
    (i) => i.status === "completed" || i.status === "skipped",
  ).length;
  const totalQueue = queue.items.length;
  const progressRatio = totalQueue > 0 ? doneCount / totalQueue : 0;

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[var(--bg-canvas)]/90 px-6 py-3.5 backdrop-blur-md">
      <div className="flex items-baseline gap-2.5">
        <h1 className="m-0 text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
          {title}
        </h1>
        <span className="tabular-nums text-[13px] font-medium text-[var(--text-tertiary)]">
          {count}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Capsule Search */}
        <div className="relative flex items-center">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 text-[var(--text-tertiary)]"
          />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="搜索软件"
            className="h-8 w-52 rounded-full border border-[var(--hairline)] bg-[var(--bg-surface)] pl-8 pr-7 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-all focus:w-64 focus:border-[var(--accent)] focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X size={10} strokeWidth={2.6} />
            </button>
          )}
        </div>

        {/* iOS Segmented Control */}
        {showInstalledSegment && (
          <div className="flex h-8 items-center rounded-[10px] bg-[var(--bg-surface-secondary)] p-[3px]">
            {(
              [
                { key: "all", label: "全部" },
                { key: "uninstalled", label: "未装" },
                { key: "installed", label: "已装" },
              ] as const
            ).map((seg) => {
              const active = installedFilter === seg.key;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => onInstalledFilterChange(seg.key)}
                  className={`h-full rounded-[7px] px-2.5 text-[12px] font-medium transition-all ${
                    active
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {seg.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Sort + View Mode */}
        {showViewControls && (
          <>
            <div className="relative flex h-8 items-center rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-surface)] px-2">
              <ArrowUpDown size={13} className="mr-1 text-[var(--text-tertiary)]" />
              <select
                value={sortKey}
                onChange={(e) => onSortKeyChange(e.target.value as SortKey)}
                aria-label="排序"
                className="cursor-pointer appearance-none bg-transparent pr-1 text-[12px] font-medium text-[var(--text-primary)] focus:outline-none"
              >
                <option value="name">名称</option>
                <option value="modified">最新</option>
                <option value="size">大小</option>
              </select>
            </div>

            <div className="flex h-8 items-center rounded-[10px] bg-[var(--bg-surface-secondary)] p-[3px]">
              <button
                type="button"
                onClick={() => onViewModeChange("grid")}
                aria-label="网格视图"
                className={`flex h-full w-7 items-center justify-center rounded-[7px] transition-all ${
                  viewMode === "grid"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <LayoutGrid size={14} />
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange("list")}
                aria-label="列表视图"
                className={`flex h-full w-7 items-center justify-center rounded-[7px] transition-all ${
                  viewMode === "list"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <List size={14} />
              </button>
            </div>
          </>
        )}

        {/* Queue Status Button */}
        <button
          type="button"
          onClick={onOpenQueue}
          className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-all ${
            queue.isRunning
              ? "bg-[var(--accent)] text-white shadow-[0_2px_10px_rgba(0,122,255,0.35)]"
              : totalQueue > 0
                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          {queue.isRunning ? (
            <svg className="h-3.5 w-3.5 -rotate-90" viewBox="0 0 20 20">
              <circle
                cx="10"
                cy="10"
                r="7.5"
                fill="none"
                stroke="rgba(255,255,255,0.3)"
                strokeWidth="2.5"
              />
              <circle
                cx="10"
                cy="10"
                r="7.5"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={47.1}
                strokeDashoffset={47.1 * (1 - progressRatio)}
              />
            </svg>
          ) : (
            <ListChecks size={14} />
          )}
          <span className="tabular-nums">
            {totalQueue > 0 ? `${doneCount}/${totalQueue}` : "队列"}
          </span>
        </button>
      </div>
    </div>
  );
}
