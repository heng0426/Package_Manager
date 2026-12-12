import {
  FolderArchive,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Pencil,
  Play,
  Shield,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import {
  GlassMenuItem,
  GlassMenuSeparator,
} from "@/components/liquid-glass/glass-menu";
import type { PackageItem } from "../types";

export interface PackageActionHandlers {
  onLaunch: (pkg: PackageItem, admin?: boolean) => void;
  onExtract: (pkg: PackageItem) => void;
  onOpenOptions: (pkg: PackageItem) => void;
  onAddToProfile: (pkg: PackageItem) => void;
  onMove: (pkg: PackageItem) => void;
  onRename: (pkg: PackageItem) => void;
  onReveal: (pkg: PackageItem) => void;
  onTrash: (pkg: PackageItem) => void;
}

interface PackageMenuItemsProps extends PackageActionHandlers {
  pkg: PackageItem;
}

const ITEM_CLASS = "h-9! rounded-[12px]! px-3! text-[13.5px]!";

export function PackageMenuItems({
  pkg,
  onLaunch,
  onExtract,
  onOpenOptions,
  onAddToProfile,
  onMove,
  onRename,
  onReveal,
  onTrash,
}: PackageMenuItemsProps) {
  return (
    <>
      <GlassMenuItem
        className={ITEM_CLASS}
        onSelect={() => onLaunch(pkg, false)}
      >
        <Play />
        <span>{pkg.kind === "archive" ? "系统默认打开" : "打开安装"}</span>
      </GlassMenuItem>

      {pkg.kind === "installer" && (
        <GlassMenuItem
          className={ITEM_CLASS}
          onSelect={() => onLaunch(pkg, true)}
        >
          <Shield />
          <span>以管理员身份运行</span>
        </GlassMenuItem>
      )}

      {pkg.kind === "archive" && (
        <GlassMenuItem
          className={ITEM_CLASS}
          onSelect={() => onExtract(pkg)}
        >
          <FolderArchive />
          <span>解压到便携目录</span>
        </GlassMenuItem>
      )}

      <GlassMenuSeparator />

      <GlassMenuItem
        className={ITEM_CLASS}
        onSelect={() => onOpenOptions(pkg)}
      >
        <SlidersHorizontal />
        <span>启动与静默参数</span>
      </GlassMenuItem>

      <GlassMenuItem
        className={ITEM_CLASS}
        onSelect={() => onAddToProfile(pkg)}
      >
        <FolderPlus />
        <span>加入装机方案</span>
      </GlassMenuItem>

      <GlassMenuSeparator />

      <GlassMenuItem className={ITEM_CLASS} onSelect={() => onMove(pkg)}>
        <FolderInput />
        <span>移动到分类</span>
      </GlassMenuItem>

      <GlassMenuItem className={ITEM_CLASS} onSelect={() => onRename(pkg)}>
        <Pencil />
        <span>重命名</span>
      </GlassMenuItem>

      <GlassMenuItem className={ITEM_CLASS} onSelect={() => onReveal(pkg)}>
        <FolderOpen />
        <span>在资源管理器中显示</span>
      </GlassMenuItem>

      <GlassMenuSeparator />

      <GlassMenuItem
        destructive
        className={ITEM_CLASS}
        onSelect={() => onTrash(pkg)}
      >
        <Trash2 />
        <span>移入回收站</span>
      </GlassMenuItem>
    </>
  );
}
