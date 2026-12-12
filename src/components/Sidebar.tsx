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
  const isNavActive = (target: NavTarget) => {
    if (nav.type !== target.type) return false;
    if (nav.type === "category" && target.type === "category") return nav.id === target.id;
    if (nav.type === "profile" && target.type === "profile") return nav.id === target.id;
    return true;
  };

  const itemClass = (active: boolean) =>
    `group flex w-full items-center justify-between rounded-[10px] px-2.5 py-[7px] text-[13px] font-medium transition-all duration-150 ${
      active
        ? "bg-[var(--accent)] text-white shadow-[0_2px_8px_rgba(0,122,255,0.28)]"
        : "text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)]/75"
    }`;

  return (
    <aside className="ios-sidebar flex w-[236px] shrink-0 flex-col border-r border-[var(--hairline)]">
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {/* Quick Views */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => onSelectNav({ type: "all" })}
            className={itemClass(isNavActive({ type: "all" }))}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Layers
                size={15}
                className={
                  isNavActive({ type: "all" })
                    ? "text-white"
                    : "text-[var(--accent)]"
                }
              />
              <span>全部软件</span>
            </span>
            <span
              className={`tabular-nums text-[12px] ${
                isNavActive({ type: "all" })
                  ? "text-white/85"
                  : "text-[var(--text-tertiary)]"
              }`}
            >
              {totalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectNav({ type: "uninstalled" })}
            className={itemClass(isNavActive({ type: "uninstalled" }))}
          >
            <span className="flex items-center gap-2.5 truncate">
              <CircleDashed
                size={15}
                className={
                  isNavActive({ type: "uninstalled" })
                    ? "text-white"
                    : "text-[var(--green)]"
                }
              />
              <span>未安装</span>
            </span>
            <span
              className={`tabular-nums text-[12px] ${
                isNavActive({ type: "uninstalled" })
                  ? "text-white/85"
                  : "text-[var(--text-tertiary)]"
              }`}
            >
              {uninstalledCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectNav({ type: "duplicates" })}
            className={itemClass(isNavActive({ type: "duplicates" }))}
          >
            <span className="flex items-center gap-2.5 truncate">
              <CopyCheck
                size={15}
                className={
                  isNavActive({ type: "duplicates" })
                    ? "text-white"
                    : "text-[var(--orange)]"
                }
              />
              <span>重复检测</span>
            </span>
            {duplicateCount > 0 && (
              <span
                className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${
                  isNavActive({ type: "duplicates" })
                    ? "bg-white/25 text-white"
                    : "bg-[var(--orange-soft)] text-[var(--orange)]"
                }`}
              >
                {duplicateCount}
              </span>
            )}
          </button>
        </div>

        {/* Deploy Profiles */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between px-2.5">
            <span className="text-[11px] font-semibold text-[var(--text-tertiary)]">
              装机方案
            </span>
            <button
              type="button"
              onClick={onCreateProfile}
              title="新建装机方案"
              className="flex h-5 w-5 items-center justify-center rounded-md text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--accent)]"
            >
              <Plus size={13} strokeWidth={2.4} />
            </button>
          </div>

          {profiles.length === 0 ? (
            <button
              type="button"
              onClick={onCreateProfile}
              className="flex w-full items-center gap-2 rounded-[10px] border border-dashed border-[var(--border)] px-2.5 py-2 text-[12px] text-[var(--text-tertiary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Plus size={13} />
              <span>新建装机方案</span>
            </button>
          ) : (
            <div className="space-y-0.5">
              {profiles.map((p) => {
                const active = isNavActive({ type: "profile", id: p.id });
                const IconComp = PROFILE_ICONS[p.icon] ?? Sparkles;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectNav({ type: "profile", id: p.id })}
                    className={itemClass(active)}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <IconComp
                        size={15}
                        className={active ? "text-white" : "text-[var(--accent)]"}
                      />
                      <span className="truncate">{p.name}</span>
                    </span>
                    <span
                      className={`tabular-nums text-[12px] ${
                        active ? "text-white/85" : "text-[var(--text-tertiary)]"
                      }`}
                    >
                      {p.items.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Repository Folder Categories */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between px-2.5">
            <span className="text-[11px] font-semibold text-[var(--text-tertiary)]">
              分类目录
            </span>
            <button
              type="button"
              onClick={onCreateCategory}
              title="新建分类文件夹"
              className="flex h-5 w-5 items-center justify-center rounded-md text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--accent)]"
            >
              <Plus size={13} strokeWidth={2.4} />
            </button>
          </div>

          <div className="space-y-0.5">
            {categories.map((cat) => {
              const active = isNavActive({ type: "category", id: cat.id });
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectNav({ type: "category", id: cat.id })}
                  className={itemClass(active)}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Folder
                      size={15}
                      className={
                        active ? "text-white" : "text-[var(--text-secondary)]"
                      }
                    />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <span
                    className={`tabular-nums text-[12px] ${
                      active ? "text-white/85" : "text-[var(--text-tertiary)]"
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Compact Utility Bar */}
      <div className="flex items-center justify-between border-t border-[var(--hairline)] px-3 py-2.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            title={resolvedTheme === "dark" ? "切换浅色" : "切换深色"}
            className="flex h-8 w-8 items-center justify-center rounded-[9px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-primary)]"
          >
            {resolvedTheme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            type="button"
            onClick={onRefresh}
            title="重新扫描仓库与已装状态"
            className="flex h-8 w-8 items-center justify-center rounded-[9px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-primary)]"
          >
            <RefreshCw size={15} />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="flex h-8 items-center gap-1.5 rounded-[9px] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-primary)]"
        >
          <Settings size={14} />
          <span>设置</span>
        </button>
      </div>
    </aside>
  );
}
