import { useState } from "react";
import { motion } from "motion/react";
import { Folder, X } from "lucide-react";
import type { CategoryInfo, PackageItem } from "../types";

interface RenameModalProps {
  pkg: PackageItem;
  onClose: () => void;
  onConfirm: (newName: string) => void;
}

export function RenameModal({ pkg, onClose, onConfirm }: RenameModalProps) {
  const [name, setName] = useState(pkg.fileName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed === pkg.fileName) {
      onClose();
      return;
    }
    onConfirm(trimmed);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[4px]"
    >
      <motion.form
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--bg-surface)]"
        style={{ boxShadow: "var(--shadow-float)" }}
      >
        <div className="flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
          <h3 className="m-0 text-[15px] font-semibold text-[var(--text-primary)]">
            重命名文件
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)]"
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-5">
          <input
            autoFocus
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-9 w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--hairline)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-[10px] bg-[var(--bg-surface-secondary)] px-4 text-[13px] font-medium text-[var(--text-primary)]"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="h-8 rounded-[10px] bg-[var(--accent)] px-4 text-[13px] font-semibold text-white disabled:opacity-40"
          >
            确定
          </button>
        </div>
      </motion.form>
    </div>
  );
}

interface MoveCategoryModalProps {
  pkg: PackageItem;
  categories: CategoryInfo[];
  onClose: () => void;
  onSelectCategory: (categoryId: string) => void;
}

export function MoveCategoryModal({
  pkg,
  categories,
  onClose,
  onSelectCategory,
}: MoveCategoryModalProps) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[4px]"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[360px] overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--bg-surface)]"
        style={{ boxShadow: "var(--shadow-float)" }}
      >
        <div className="flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
          <h3 className="m-0 truncate text-[15px] font-semibold text-[var(--text-primary)]">
            移动到分类
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)]"
          >
            <X size={14} />
          </button>
        </div>

        <div className="max-h-72 space-y-1 overflow-y-auto p-3.5">
          {categories
            .filter((c) => c.id !== pkg.categoryId)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  onSelectCategory(cat.id);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-[11px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
              >
                <span className="flex items-center gap-2.5">
                  <Folder size={15} />
                  <span>{cat.name}</span>
                </span>
                <span className="tabular-nums text-[12px] text-[var(--text-tertiary)]">
                  {cat.count}
                </span>
              </button>
            ))}
        </div>
      </motion.div>
    </div>
  );
}

interface CreateCategoryModalProps {
  onClose: () => void;
  onConfirm: (folderName: string) => void;
}

export function CreateCategoryModal({
  onClose,
  onConfirm,
}: CreateCategoryModalProps) {
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onConfirm(trimmed);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[4px]"
    >
      <motion.form
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[360px] overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--bg-surface)]"
        style={{ boxShadow: "var(--shadow-float)" }}
      >
        <div className="flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
          <h3 className="m-0 text-[15px] font-semibold text-[var(--text-primary)]">
            新建分类文件夹
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)]"
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-5">
          <input
            autoFocus
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="如：10_设计工具"
            className="h-9 w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--hairline)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-[10px] bg-[var(--bg-surface-secondary)] px-4 text-[13px] font-medium text-[var(--text-primary)]"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="h-8 rounded-[10px] bg-[var(--accent)] px-4 text-[13px] font-semibold text-white disabled:opacity-40"
          >
            创建
          </button>
        </div>
      </motion.form>
    </div>
  );
}
