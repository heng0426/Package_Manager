import { useEffect, useRef } from "react";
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
import type { PackageItem } from "../types";

interface ContextMenuProps {
  x: number;
  y: number;
  pkg: PackageItem;
  onClose: () => void;
  onLaunch: (pkg: PackageItem, admin?: boolean) => void;
  onExtract: (pkg: PackageItem) => void;
  onOpenOptions: (pkg: PackageItem) => void;
  onAddToProfile: (pkg: PackageItem) => void;
  onMove: (pkg: PackageItem) => void;
  onRename: (pkg: PackageItem) => void;
  onReveal: (pkg: PackageItem) => void;
  onTrash: (pkg: PackageItem) => void;
}

export function ContextMenu({
  x,
  y,
  pkg,
  onClose,
  onLaunch,
  onExtract,
  onOpenOptions,
  onAddToProfile,
  onMove,
  onRename,
  onReveal,
  onTrash,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const safeLeft = Math.min(x, window.innerWidth - 224);
  const safeTop = Math.min(y, window.innerHeight - 360);

  const row =
    "flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--accent)] hover:text-white";

  return (
    <div
      ref={menuRef}
      style={{
        left: Math.max(8, safeLeft),
        top: Math.max(8, safeTop),
        boxShadow: "var(--shadow-menu)",
      }}
      className="ios-glass fixed z-50 w-[212px] rounded-[13px] p-1.5"
    >
      <button
        type="button"
        onClick={() => {
          onLaunch(pkg, false);
          onClose();
        }}
        className={row}
      >
        <Play size={13} />
        <span>{pkg.kind === "archive" ? "系统默认打开" : "打开安装"}</span>
      </button>

      {pkg.kind === "installer" && (
        <button
          type="button"
          onClick={() => {
            onLaunch(pkg, true);
            onClose();
          }}
          className={row}
        >
          <Shield size={13} />
          <span>以管理员身份运行</span>
        </button>
      )}

      {pkg.kind === "archive" && (
        <button
          type="button"
          onClick={() => {
            onExtract(pkg);
            onClose();
          }}
          className={row}
        >
          <FolderArchive size={13} />
          <span>解压到便携目录</span>
        </button>
      )}

      <div className="my-1 h-px bg-[var(--hairline)]" />

      <button
        type="button"
        onClick={() => {
          onOpenOptions(pkg);
          onClose();
        }}
        className={row}
      >
        <SlidersHorizontal size={13} />
        <span>启动与静默参数</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onAddToProfile(pkg);
          onClose();
        }}
        className={row}
      >
        <FolderPlus size={13} />
        <span>加入装机方案</span>
      </button>

      <div className="my-1 h-px bg-[var(--hairline)]" />

      <button
        type="button"
        onClick={() => {
          onMove(pkg);
          onClose();
        }}
        className={row}
      >
        <FolderInput size={13} />
        <span>移动到分类</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onRename(pkg);
          onClose();
        }}
        className={row}
      >
        <Pencil size={13} />
        <span>重命名</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onReveal(pkg);
          onClose();
        }}
        className={row}
      >
        <FolderOpen size={13} />
        <span>在资源管理器中显示</span>
      </button>

      <div className="my-1 h-px bg-[var(--hairline)]" />

      <button
        type="button"
        onClick={() => {
          onTrash(pkg);
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[var(--red)] transition-colors hover:bg-[var(--red)] hover:text-white"
      >
        <Trash2 size={13} />
        <span>移入回收站</span>
      </button>
    </div>
  );
}
