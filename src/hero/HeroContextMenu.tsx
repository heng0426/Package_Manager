import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
import { Separator } from "@heroui/react";
import type { PackageItem } from "@/types";

export interface HeroPackageActions {
  onLaunch: (pkg: PackageItem, admin?: boolean) => void;
  onExtract: (pkg: PackageItem) => void;
  onInspect: (pkg: PackageItem) => void;
  onAddToProfile: (pkg: PackageItem) => void;
  onMove: (pkg: PackageItem) => void;
  onRename: (pkg: PackageItem) => void;
  onReveal: (pkg: PackageItem) => void;
  onTrash: (pkg: PackageItem) => void;
}

interface HeroContextMenuProps extends HeroPackageActions {
  menu: { x: number; y: number; pkg: PackageItem } | null;
  onClose: () => void;
}

export function HeroContextMenu({
  menu,
  onClose,
  ...actions
}: HeroContextMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({
    left: -9999,
    top: -9999,
  });

  useLayoutEffect(() => {
    if (!menu) return;
    const el = panelRef.current;
    const width = el?.offsetWidth ?? 210;
    const height = el?.offsetHeight ?? 310;
    const pad = 10;
    const left = Math.min(
      Math.max(pad, menu.x),
      window.innerWidth - width - pad,
    );
    const top = Math.min(
      Math.max(pad, menu.y),
      window.innerHeight - height - pad,
    );
    setPos({ left, top });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (panelRef.current?.contains(e.target as Node)) return;
      onClose();
    };
    const onScroll = () => onClose();
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const { pkg } = menu;
  const run = (fn: () => void) => {
    onClose();
    fn();
  };

  const itemCls =
    "flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-[12.5px] font-medium text-foreground transition-colors hover:bg-default/80 [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted";

  return createPortal(
    <div
      ref={panelRef}
      role="menu"
      aria-label={`${pkg.displayName} 操作菜单`}
      style={{ left: pos.left, top: pos.top }}
      className="fixed z-50 w-52 rounded-2xl border border-border bg-overlay p-1.5 shadow-(--overlay-shadow)"
    >
      <button
        type="button"
        role="menuitem"
        className={itemCls}
        onClick={() => run(() => actions.onLaunch(pkg, false))}
      >
        <Play />
        <span>{pkg.kind === "archive" ? "系统默认打开" : "打开安装"}</span>
      </button>

      {pkg.kind === "installer" && (
        <button
          type="button"
          role="menuitem"
          className={itemCls}
          onClick={() => run(() => actions.onLaunch(pkg, true))}
        >
          <Shield />
          <span>以管理员身份运行</span>
        </button>
      )}

      {pkg.kind === "archive" && (
        <button
          type="button"
          role="menuitem"
          className={itemCls}
          onClick={() => run(() => actions.onExtract(pkg))}
        >
          <FolderArchive />
          <span>解压到便携目录</span>
        </button>
      )}

      <Separator className="my-1" />

      <button
        type="button"
        role="menuitem"
        className={itemCls}
        onClick={() => run(() => actions.onInspect(pkg))}
      >
        <SlidersHorizontal />
        <span>启动与静默参数</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className={itemCls}
        onClick={() => run(() => actions.onAddToProfile(pkg))}
      >
        <FolderPlus />
        <span>加入装机方案</span>
      </button>

      <Separator className="my-1" />

      <button
        type="button"
        role="menuitem"
        className={itemCls}
        onClick={() => run(() => actions.onMove(pkg))}
      >
        <FolderInput />
        <span>移动到分类</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className={itemCls}
        onClick={() => run(() => actions.onRename(pkg))}
      >
        <Pencil />
        <span>重命名</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className={itemCls}
        onClick={() => run(() => actions.onReveal(pkg))}
      >
        <FolderOpen />
        <span>在资源管理器中显示</span>
      </button>

      <Separator className="my-1" />

      <button
        type="button"
        role="menuitem"
        className="flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-[12.5px] font-medium text-danger transition-colors hover:bg-danger-soft [&_svg]:size-3.5 [&_svg]:shrink-0"
        onClick={() => run(() => actions.onTrash(pkg))}
      >
        <Trash2 />
        <span>移入回收站</span>
      </button>
    </div>,
    document.body,
  );
}
