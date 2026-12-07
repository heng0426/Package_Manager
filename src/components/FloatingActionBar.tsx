import { AnimatePresence, motion } from "motion/react";
import {
  CheckSquare,
  FolderPlus,
  Play,
  Trash2,
  X,
  Zap,
} from "lucide-react";

interface FloatingActionBarProps {
  selectedCount: number;
  allSelected: boolean;
  onStartSequential: () => void;
  onStartParallel: () => void;
  onAddToProfile: () => void;
  onToggleSelectAll: () => void;
  onTrashSelected: () => void;
  onClearSelection: () => void;
}

export function FloatingActionBar({
  selectedCount,
  allSelected,
  onStartSequential,
  onStartParallel,
  onAddToProfile,
  onToggleSelectAll,
  onTrashSelected,
  onClearSelection,
}: FloatingActionBarProps) {
  return (
    <AnimatePresence>
      {selectedCount > 0 && (
        <motion.div
          initial={{ y: 80, opacity: 0, scale: 0.94 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 80, opacity: 0, scale: 0.94 }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
          className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2"
        >
          <div
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-white backdrop-blur-2xl"
            style={{
              background: "var(--bg-pill-dark)",
              boxShadow: "var(--shadow-float)",
            }}
          >
            {/* Selection Counter */}
            <div className="flex items-center gap-2 pl-2 pr-1.5">
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#0A84FF] px-1.5 tabular-nums text-[12px] font-bold">
                {selectedCount}
              </span>
              <span className="text-[12.5px] font-medium text-white/85">已选</span>
            </div>

            <div className="h-4 w-px bg-white/15" />

            {/* Primary: Sequential Queue Install */}
            <button
              type="button"
              onClick={onStartSequential}
              className="flex h-8 items-center gap-1.5 rounded-full bg-[#0A84FF] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#3399FF]"
            >
              <Play size={12} fill="currentColor" />
              <span>队列安装</span>
            </button>

            {/* Secondary: Launch All Simultaneously */}
            <button
              type="button"
              onClick={onStartParallel}
              className="flex h-8 items-center gap-1.5 rounded-full bg-white/12 px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-white/20"
            >
              <Zap size={13} />
              <span>同时打开</span>
            </button>

            {/* Add to Profile */}
            <button
              type="button"
              onClick={onAddToProfile}
              className="flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[12.5px] font-medium text-white/90 transition-colors hover:bg-white/20"
            >
              <FolderPlus size={13} />
              <span>加入方案</span>
            </button>

            {/* Select All / Unselect */}
            <button
              type="button"
              onClick={onToggleSelectAll}
              title={allSelected ? "取消全选" : "全选当前视图"}
              className="flex h-8 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium text-white/80 transition-colors hover:bg-white/12 hover:text-white"
            >
              <CheckSquare size={13} />
              <span>{allSelected ? "全不选" : "全选"}</span>
            </button>

            {/* Trash */}
            <button
              type="button"
              onClick={onTrashSelected}
              title="移入回收站"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#FF453A] transition-colors hover:bg-[#FF453A]/20"
            >
              <Trash2 size={14} />
            </button>

            {/* Clear */}
            <button
              type="button"
              onClick={onClearSelection}
              aria-label="取消选择"
              className="flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition-colors hover:bg-white/12 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
