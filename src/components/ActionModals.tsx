import { useEffect, useRef, useState } from "react";
import { Folder } from "lucide-react";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import type { CategoryInfo, PackageItem } from "../types";

interface RenameModalProps {
  pkg: PackageItem | null;
  onClose: () => void;
  onConfirm: (pkg: PackageItem, newName: string) => void;
}

export function RenameModal({ pkg, onClose, onConfirm }: RenameModalProps) {
  const [name, setName] = useState("");
  const lastPkgRef = useRef<PackageItem | null>(null);
  if (pkg) lastPkgRef.current = pkg;

  useEffect(() => {
    if (pkg) setName(pkg.fileName);
  }, [pkg]);

  const activePkg = pkg ?? lastPkgRef.current;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePkg) return;
    const trimmed = name.trim();
    if (!trimmed || trimmed === activePkg.fileName) {
      onClose();
      return;
    }
    onConfirm(activePkg, trimmed);
    onClose();
  };

  return (
    <GlassDialog
      open={Boolean(pkg)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <GlassDialogContent>
        <GlassDialogTitle>重命名文件</GlassDialogTitle>
        <GlassDialogDescription className="truncate">
          {activePkg?.fileName}
        </GlassDialogDescription>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <GlassInput
            autoFocus
            size="sm"
            value={name}
            onValueChange={setName}
            clearLabel="清空文件名"
            aria-label="新文件名"
            className="w-full"
          />

          <GlassDialogFooter>
            <GlassDialogClose>取消</GlassDialogClose>
            <GlassDialogClose
              type="submit"
              variant="solid"
              disabled={!name.trim()}
            >
              确定
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  );
}

interface MoveCategoryModalProps {
  pkg: PackageItem | null;
  categories: CategoryInfo[];
  onClose: () => void;
  onSelectCategory: (pkg: PackageItem, categoryId: string) => void;
}

export function MoveCategoryModal({
  pkg,
  categories,
  onClose,
  onSelectCategory,
}: MoveCategoryModalProps) {
  const lastPkgRef = useRef<PackageItem | null>(null);
  if (pkg) lastPkgRef.current = pkg;
  const activePkg = pkg ?? lastPkgRef.current;

  const targets = activePkg
    ? categories.filter((c) => c.id !== activePkg.categoryId)
    : [];

  return (
    <GlassDialog
      open={Boolean(pkg)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <GlassDialogContent>
        <GlassDialogTitle>移动到分类</GlassDialogTitle>
        <GlassDialogDescription className="truncate">
          {activePkg?.displayName}
        </GlassDialogDescription>

        <div className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
          {targets.length === 0 ? (
            <div className="py-6 text-center text-[13px] opacity-60">
              暂无其他分类目录
            </div>
          ) : (
            targets.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  if (!activePkg) return;
                  onSelectCategory(activePkg, cat.id);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-[12px] px-3 py-2.5 text-left text-[13px] font-medium transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
              >
                <span className="flex items-center gap-2.5">
                  <Folder size={15} />
                  <span>{cat.name}</span>
                </span>
                <span className="tabular-nums text-[12px] opacity-60">
                  {cat.count}
                </span>
              </button>
            ))
          )}
        </div>

        <GlassDialogFooter>
          <GlassDialogClose>取消</GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
}

interface CreateCategoryModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (folderName: string) => void;
}

export function CreateCategoryModal({
  open,
  onClose,
  onConfirm,
}: CreateCategoryModalProps) {
  const [name, setName] = useState("");

  useEffect(() => {
    if (open) setName("");
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onConfirm(trimmed);
    onClose();
  };

  return (
    <GlassDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <GlassDialogContent>
        <GlassDialogTitle>新建分类文件夹</GlassDialogTitle>
        <GlassDialogDescription>
          将在仓库根目录下创建新的软件分类文件夹。
        </GlassDialogDescription>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <GlassInput
            autoFocus
            size="sm"
            value={name}
            onValueChange={setName}
            placeholder="如：10_设计工具"
            clearLabel="清空"
            aria-label="分类文件夹名称"
            className="w-full"
          />

          <GlassDialogFooter>
            <GlassDialogClose>取消</GlassDialogClose>
            <GlassDialogClose
              type="submit"
              variant="solid"
              disabled={!name.trim()}
            >
              创建
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  );
}
