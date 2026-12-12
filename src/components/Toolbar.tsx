import { useEffect, useRef } from "react";
import {
  ArrowUpDown,
  Check,
  LayoutGrid,
  List,
  ListChecks,
  Search,
} from "lucide-react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
} from "@/components/liquid-glass/glass-button-group";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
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

const SORT_LABELS: Record<SortKey, string> = {
  name: "名称",
  modified: "最新",
  size: "大小",
};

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
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[var(--bg-sidebar)] px-6 py-3 backdrop-blur-xl">
      <div className="flex items-baseline gap-2.5">
        <h1 className="m-0 text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
          {title}
        </h1>
        <span className="tabular-nums text-[13px] font-medium text-[var(--text-tertiary)]">
          {count}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <GlassInput
          ref={inputRef}
          size="sm"
          value={search}
          onValueChange={onSearchChange}
          start={<Search />}
          placeholder="搜索软件"
          clearLabel="清空搜索"
          aria-label="搜索软件"
          className="w-52 transition-[width] duration-200 focus-within:w-64"
        />

        {showInstalledSegment && (
          <GlassTabs<InstalledFilter>
            aria-label="安装状态筛选"
            size="sm"
            value={installedFilter}
            onValueChange={onInstalledFilterChange}
            highlightClassName="bg-white dark:bg-[#232A38]"
            options={[
              { value: "all", label: "全部" },
              { value: "uninstalled", label: "未装" },
              { value: "installed", label: "已装" },
            ]}
          />
        )}

        {showViewControls && (
          <>
            <GlassDropdownMenu>
              <GlassButtonGroup size="sm" material="clear" aria-label="排序方式">
                <GlassDropdownMenuTrigger asChild>
                  <GlassButtonGroupItem aria-label={`排序：${SORT_LABELS[sortKey]}`}>
                    <ArrowUpDown />
                    <span>{SORT_LABELS[sortKey]}</span>
                  </GlassButtonGroupItem>
                </GlassDropdownMenuTrigger>
              </GlassButtonGroup>
              <GlassDropdownMenuContent align="end" className="min-w-36">
                {(
                  [
                    ["name", "按名称"],
                    ["modified", "按最新"],
                    ["size", "按大小"],
                  ] as const
                ).map(([key, label]) => (
                  <GlassDropdownMenuItem
                    key={key}
                    onSelect={() => onSortKeyChange(key)}
                    className="h-9! justify-between rounded-[12px]! px-3! text-[13.5px]!"
                  >
                    <span>{label}</span>
                    {sortKey === key && (
                      <Check className="text-[var(--accent)]" />
                    )}
                  </GlassDropdownMenuItem>
                ))}
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>

            <GlassTabs<ViewMode>
              aria-label="视图模式"
              size="sm"
              value={viewMode}
              onValueChange={onViewModeChange}
              highlightClassName="bg-white dark:bg-[#232A38]"
              options={[
                {
                  value: "grid",
                  label: "",
                  icon: <LayoutGrid />,
                  "aria-label": "网格视图",
                },
                {
                  value: "list",
                  label: "",
                  icon: <List />,
                  "aria-label": "列表视图",
                },
              ]}
            />
          </>
        )}

        <GlassButton
          size="sm"
          material={queue.isRunning ? "tinted" : "clear"}
          onClick={onOpenQueue}
          className={
            queue.isRunning
              ? "bg-[#007AFF] text-white dark:bg-[#0A84FF]"
              : totalQueue > 0
                ? "text-[#007AFF]! dark:text-[#0A84FF]!"
                : undefined
          }
          icon={
            queue.isRunning ? (
              <svg className="-rotate-90" viewBox="0 0 20 20">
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
              <ListChecks />
            )
          }
          iconPosition="start"
        >
          {totalQueue > 0 ? `${doneCount}/${totalQueue}` : "队列"}
        </GlassButton>
      </div>
    </div>
  );
}
