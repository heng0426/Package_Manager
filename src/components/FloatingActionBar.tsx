import { AnimatePresence, motion } from "motion/react";
import {
  CheckSquare,
  FolderPlus,
  Play,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from "@/components/liquid-glass/glass-button-group";
import { GlassCard } from "@/components/liquid-glass/glass-card";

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
          <GlassCard
            tint={0.62}
            blur={12}
            className="flex items-center gap-2 rounded-full! px-3 py-2 text-[var(--text-primary)] shadow-[var(--shadow-float)]"
          >
            <div className="flex items-center gap-2 pl-1.5 pr-1">
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#007AFF] px-1.5 tabular-nums text-[12px] font-bold text-white dark:bg-[#0A84FF]">
                {selectedCount}
              </span>
              <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">
                已选
              </span>
            </div>

            <GlassButton
              size="sm"
              material="tinted"
              onClick={onStartSequential}
              icon={<Play fill="currentColor" />}
              iconPosition="start"
              className="bg-[#007AFF] text-white dark:bg-[#0A84FF]"
            >
              队列安装
            </GlassButton>

            <GlassButtonGroup size="sm" material="clear" aria-label="批量操作">
              <GlassButtonGroupItem onClick={onStartParallel}>
                <Zap />
                <span>同时打开</span>
              </GlassButtonGroupItem>
              <GlassButtonGroupItem onClick={onAddToProfile}>
                <FolderPlus />
                <span>加入方案</span>
              </GlassButtonGroupItem>
              <GlassButtonGroupItem
                onClick={onToggleSelectAll}
                title={allSelected ? "取消全选" : "全选当前视图"}
              >
                <CheckSquare />
                <span>{allSelected ? "全不选" : "全选"}</span>
              </GlassButtonGroupItem>
              <GlassButtonGroupSeparator />
              <GlassButtonGroupItem
                onClick={onTrashSelected}
                title="移入回收站"
                aria-label="移入回收站"
                className="px-2.5 text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
              >
                <Trash2 />
              </GlassButtonGroupItem>
              <GlassButtonGroupItem
                onClick={onClearSelection}
                title="取消选择"
                aria-label="取消选择"
                className="px-2.5"
              >
                <X />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
          </GlassCard>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
