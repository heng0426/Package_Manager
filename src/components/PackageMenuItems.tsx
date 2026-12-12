import type { ReactNode } from "react";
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
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
} from "@/components/liquid-glass/glass-dropdown-menu";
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

const ITEM_CLASS = "h-9! rounded-[12px]! px-3! text-[13.5px]!";

export function buildPackageMenuItems(
  pkg: PackageItem,
  actions: PackageActionHandlers,
): ReactNode[] {
  const items: ReactNode[] = [
    <GlassDropdownMenuItem
      key="launch"
      className={ITEM_CLASS}
      onSelect={() => actions.onLaunch(pkg, false)}
    >
      <Play />
      <span>{pkg.kind === "archive" ? "系统默认打开" : "打开安装"}</span>
    </GlassDropdownMenuItem>,
  ];

  if (pkg.kind === "installer") {
    items.push(
      <GlassDropdownMenuItem
        key="admin"
        className={ITEM_CLASS}
        onSelect={() => actions.onLaunch(pkg, true)}
      >
        <Shield />
        <span>以管理员身份运行</span>
      </GlassDropdownMenuItem>,
    );
  }

  if (pkg.kind === "archive") {
    items.push(
      <GlassDropdownMenuItem
        key="extract"
        className={ITEM_CLASS}
        onSelect={() => actions.onExtract(pkg)}
      >
        <FolderArchive />
        <span>解压到便携目录</span>
      </GlassDropdownMenuItem>,
    );
  }

  items.push(
    <GlassDropdownMenuSeparator key="sep-1" />,
    <GlassDropdownMenuItem
      key="options"
      className={ITEM_CLASS}
      onSelect={() => actions.onOpenOptions(pkg)}
    >
      <SlidersHorizontal />
      <span>启动与静默参数</span>
    </GlassDropdownMenuItem>,
    <GlassDropdownMenuItem
      key="profile"
      className={ITEM_CLASS}
      onSelect={() => actions.onAddToProfile(pkg)}
    >
      <FolderPlus />
      <span>加入装机方案</span>
    </GlassDropdownMenuItem>,
    <GlassDropdownMenuSeparator key="sep-2" />,
    <GlassDropdownMenuItem
      key="move"
      className={ITEM_CLASS}
      onSelect={() => actions.onMove(pkg)}
    >
      <FolderInput />
      <span>移动到分类</span>
    </GlassDropdownMenuItem>,
    <GlassDropdownMenuItem
      key="rename"
      className={ITEM_CLASS}
      onSelect={() => actions.onRename(pkg)}
    >
      <Pencil />
      <span>重命名</span>
    </GlassDropdownMenuItem>,
    <GlassDropdownMenuItem
      key="reveal"
      className={ITEM_CLASS}
      onSelect={() => actions.onReveal(pkg)}
    >
      <FolderOpen />
      <span>在资源管理器中显示</span>
    </GlassDropdownMenuItem>,
    <GlassDropdownMenuSeparator key="sep-3" />,
    <GlassDropdownMenuItem
      key="trash"
      destructive
      className={ITEM_CLASS}
      onSelect={() => actions.onTrash(pkg)}
    >
      <Trash2 />
      <span>移入回收站</span>
    </GlassDropdownMenuItem>,
  );

  return items;
}
