import {
  SegmentedControl,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  Briefcase,
  CircleDashed,
  Code2,
  CopyCheck,
  Folder,
  Gamepad2,
  Image,
  Layers,
  Moon,
  Plus,
  RefreshCw,
  Rocket,
  Settings,
  Sparkles,
  Sun,
  Wrench,
} from "lucide-react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
} from "@/components/liquid-glass/glass-button-group";
import { GlassLens } from "@/components/liquid-glass/glass-lens";
import type { CategoryInfo, DeployProfile, NavTarget } from "../types";

interface SidebarProps {
  nav: NavTarget;
  onSelectNav: (nav: NavTarget) => void;
  totalCount: number;
  uninstalledCount: number;
  duplicateCount: number;
  profiles: DeployProfile[];
  categories: CategoryInfo[];
  resolvedTheme: "light" | "dark";
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onRefresh: () => void;
  onCreateProfile: () => void;
  onCreateCategory: () => void;
}

const PROFILE_ICONS: Record<string, typeof Sparkles> = {
  sparkles: Sparkles,
  rocket: Rocket,
  code: Code2,
  briefcase: Briefcase,
  gamepad: Gamepad2,
  image: Image,
  wrench: Wrench,
};

export function Sidebar({
  nav,
  onSelectNav,
  totalCount,
  uninstalledCount,
  duplicateCount,
  profiles,
  categories,
  resolvedTheme,
  onToggleTheme,
  onOpenSettings,
  onRefresh,
  onCreateProfile,
  onCreateCategory,
}: SidebarProps) {
  const activeKey =
    nav.type === "category"
      ? `category:${nav.id}`
      : nav.type === "profile"
        ? `profile:${nav.id}`
        : nav.type;

  const handleSelectKey = (next: string | null) => {
    if (!next) return;
    if (next === "all" || next === "uninstalled" || next === "duplicates") {
      onSelectNav({ type: next });
    } else if (next.startsWith("profile:")) {
      onSelectNav({ type: "profile", id: next.slice("profile:".length) });
    } else if (next.startsWith("category:")) {
      onSelectNav({ type: "category", id: next.slice("category:".length) });
    }
  };

  const renderNavItem = (
    itemValue: string,
    icon: React.ReactNode,
    label: string,
    badge: React.ReactNode,
  ) => {
    const selected = activeKey === itemValue;
    return (
      <SegmentedControlItem
        key={itemValue}
        value={itemValue}
        className={`relative flex h-9 w-full cursor-pointer items-center justify-between rounded-full px-3 text-[13px] font-semibold whitespace-nowrap transition-colors duration-200 outline-none select-none [[data-glass-moving]_&]:transition-none focus-visible:ring-2 focus-visible:ring-[#3291FF] [&_svg]:shrink-0 ${
          selected
            ? "text-neutral-900 dark:text-white [[data-glass-traveling]_&]:text-neutral-500 dark:[[data-glass-traveling]_&]:text-neutral-400"
            : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
        }`}
      >
        {selected && (
          <span
            aria-hidden
            data-glass-highlight=""
            className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06)] dark:bg-[#232A38] [[data-glass-moving]_&]:opacity-0"
          />
        )}
        <span className="relative z-20 flex min-w-0 items-center gap-2.5">
          {icon}
          <span className="truncate">{label}</span>
        </span>
        {badge !== null && (
          <span className="relative z-20 ml-2 shrink-0">{badge}</span>
        )}
      </SegmentedControlItem>
    );
  };

  return (
    <aside className="ios-sidebar flex w-[244px] shrink-0 flex-col border-r border-[var(--hairline)]">
      <div className="flex-1 overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable] pt-3.5 pr-2 pb-14 pl-3.5">
        <SegmentedControl<string>
          aria-label="侧边栏导航"
          orientation="vertical"
          value={activeKey}
          onValueChange={handleSelectKey}
          data-glass-host=""
          className="relative isolate flex flex-col"
        >
          <GlassLens value={activeKey} orientation="vertical" magnify={0} />

          {/* Quick Views */}
          <div className="flex flex-col gap-1.5 rounded-[24px] bg-black/[0.045] p-1.5 dark:bg-white/[0.07]">
            {renderNavItem(
              "all",
              <Layers size={15} className="shrink-0 text-[var(--accent)]" />,
              "全部软件",
              <span className="tabular-nums text-[12px] font-medium text-[var(--text-tertiary)]">
                {totalCount}
              </span>,
            )}
            {renderNavItem(
              "uninstalled",
              <CircleDashed
                size={15}
                className="shrink-0 text-[var(--green)]"
              />,
              "未安装",
              <span className="tabular-nums text-[12px] font-medium text-[var(--text-tertiary)]">
                {uninstalledCount}
              </span>,
            )}
            {renderNavItem(
              "duplicates",
              <CopyCheck
                size={15}
                className="shrink-0 text-[var(--orange)]"
              />,
              "重复检测",
              duplicateCount > 0 ? (
                <span className="tabular-nums rounded-full bg-[var(--orange-soft)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-[var(--orange)]">
                  {duplicateCount}
                </span>
              ) : null,
            )}
          </div>

          {/* Deploy Profiles */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between px-3">
              <span className="text-[11px] font-semibold tracking-wide text-[var(--text-tertiary)]">
                装机方案
              </span>
              <button
                type="button"
                onClick={onCreateProfile}
                title="新建装机方案"
                aria-label="新建装机方案"
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[var(--text-tertiary)] transition-colors hover:bg-black/[0.06] hover:text-[var(--accent)] dark:hover:bg-white/[0.1]"
              >
                <Plus size={14} strokeWidth={2.2} />
              </button>
            </div>

            {profiles.length === 0 ? (
              <button
                type="button"
                onClick={onCreateProfile}
                className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-full border border-dashed border-[var(--border)] px-3.5 text-[12.5px] font-medium text-[var(--text-tertiary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Plus size={14} />
                <span>新建装机方案</span>
              </button>
            ) : (
              <div className="flex flex-col gap-1.5 rounded-[24px] bg-black/[0.045] p-1.5 dark:bg-white/[0.07]">
                {profiles.map((p) => {
                  const IconComp = PROFILE_ICONS[p.icon] ?? Sparkles;
                  return renderNavItem(
                    `profile:${p.id}`,
                    <IconComp
                      size={15}
                      className="shrink-0 text-[var(--accent)]"
                    />,
                    p.name,
                    <span className="tabular-nums text-[12px] font-medium text-[var(--text-tertiary)]">
                      {p.items.length}
                    </span>,
                  );
                })}
              </div>
            )}
          </div>

          {/* Repository Folder Categories */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between px-3">
              <span className="text-[11px] font-semibold tracking-wide text-[var(--text-tertiary)]">
                分类目录
              </span>
              <button
                type="button"
                onClick={onCreateCategory}
                title="新建分类文件夹"
                aria-label="新建分类文件夹"
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[var(--text-tertiary)] transition-colors hover:bg-black/[0.06] hover:text-[var(--accent)] dark:hover:bg-white/[0.1]"
              >
                <Plus size={14} strokeWidth={2.2} />
              </button>
            </div>

            <div className="flex flex-col gap-1.5 rounded-[24px] bg-black/[0.045] p-1.5 dark:bg-white/[0.07]">
              {categories.map((cat) =>
                renderNavItem(
                  `category:${cat.id}`,
                  <Folder
                    size={15}
                    className="shrink-0 text-[var(--text-secondary)]"
                  />,
                  cat.name,
                  <span className="tabular-nums text-[12px] font-medium text-[var(--text-tertiary)]">
                    {cat.count}
                  </span>,
                ),
              )}
            </div>
          </div>
        </SegmentedControl>
      </div>

      {/* Bottom Compact Utility Bar */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--hairline)] px-3.5 py-2.5">
        <GlassButtonGroup size="sm" material="clear" aria-label="快捷工具">
          <GlassButtonGroupItem
            onClick={onToggleTheme}
            title={resolvedTheme === "dark" ? "切换浅色" : "切换深色"}
            aria-label={resolvedTheme === "dark" ? "切换浅色" : "切换深色"}
            className="px-2.5"
          >
            {resolvedTheme === "dark" ? <Sun /> : <Moon />}
          </GlassButtonGroupItem>
          <GlassButtonGroupItem
            onClick={onRefresh}
            title="重新扫描仓库与已装状态"
            aria-label="重新扫描仓库与已装状态"
            className="px-2.5"
          >
            <RefreshCw />
          </GlassButtonGroupItem>
        </GlassButtonGroup>

        <GlassButton
          size="sm"
          material="clear"
          onClick={onOpenSettings}
          icon={<Settings />}
          iconPosition="start"
          className="px-3!"
        >
          设置
        </GlassButton>
      </div>
    </aside>
  );
}
