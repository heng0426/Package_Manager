import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  FastForward,
  Loader2,
  Pause,
  Play,
  SkipForward,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from "@/components/liquid-glass/glass-button-group";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import type { QueueState } from "../types";

interface QueueDrawerProps {
  open: boolean;
  queue: QueueState;
  onClose: () => void;
  onPause: () => void;
  onResume: () => void;
  onSkip: () => void;
  onCancel: () => void;
  onClear: () => void;
}

export function QueueDrawer({
  open,
  queue,
  onClose,
  onPause,
  onResume,
  onSkip,
  onCancel,
  onClear,
}: QueueDrawerProps) {
  const total = queue.items.length;
  const done = queue.items.filter(
    (i) =>
      i.status === "completed" ||
      i.status === "skipped" ||
      i.status === "failed",
  ).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: 380, opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 380, opacity: 0.6 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="fixed bottom-3 right-3 top-14 z-50 flex w-[360px]"
          >
            <GlassCard
              className="relative flex h-full w-full flex-col rounded-[22px]!"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[var(--hairline)] px-4 py-3.5">
              <div className="flex items-center gap-2">
                <h2 className="m-0 text-[15px] font-semibold text-[var(--text-primary)]">
                  安装队列
                </h2>
                {total > 0 && (
                  <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 tabular-nums text-[11px] font-semibold text-[var(--accent)]">
                    {done}/{total}
                  </span>
                )}
              </div>
              <GlassButton
                size="sm"
                material="clear"
                onClick={onClose}
                aria-label="关闭安装队列"
                icon={<X />}
                className="w-8 px-0!"
              />
            </div>

            {/* Progress & Controls */}
            {total > 0 && (
              <div className="border-b border-[var(--hairline)] px-4 py-3">
                <div className="mb-2 flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[var(--text-secondary)]">
                    {queue.isRunning
                      ? queue.isPaused
                        ? "已暂停"
                        : queue.mode === "parallel"
                          ? "同时启动中"
                          : "顺序安装中"
                      : "队列已完成"}
                  </span>
                  <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                    {pct}%
                  </span>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-secondary)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center gap-2">
                  {queue.isRunning ? (
                    <>
                      {queue.isPaused && (
                        <GlassButton
                          size="sm"
                          material="tinted"
                          onClick={onResume}
                          icon={<Play fill="currentColor" />}
                          iconPosition="start"
                          className="flex-1 bg-[#007AFF] text-white dark:bg-[#0A84FF]"
                        >
                          继续
                        </GlassButton>
                      )}

                      <GlassButtonGroup
                        size="sm"
                        material="clear"
                        aria-label="队列控制"
                        className="flex-1"
                      >
                        {!queue.isPaused && (
                          <GlassButtonGroupItem onClick={onPause} className="flex-1">
                            <Pause />
                            <span>暂停</span>
                          </GlassButtonGroupItem>
                        )}
                        {queue.mode === "sequential" && (
                          <GlassButtonGroupItem onClick={onSkip} className="flex-1">
                            <SkipForward />
                            <span>跳过</span>
                          </GlassButtonGroupItem>
                        )}
                        <GlassButtonGroupSeparator />
                        <GlassButtonGroupItem
                          onClick={onCancel}
                          className="text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                        >
                          <Square fill="currentColor" />
                          <span>终止</span>
                        </GlassButtonGroupItem>
                      </GlassButtonGroup>
                    </>
                  ) : (
                    <GlassButton
                      size="sm"
                      material="clear"
                      onClick={onClear}
                      icon={<Trash2 />}
                      iconPosition="start"
                      className="w-full"
                    >
                      清空记录
                    </GlassButton>
                  )}
                </div>
              </div>
            )}

            {/* Queue Items */}
            <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-2.5">
              {total === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--text-tertiary)]">
                  <FastForward size={28} strokeWidth={1.6} />
                  <span className="text-[13px]">暂无安装任务</span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {queue.items.map((item, idx) => (
                    <div
                      key={`${item.packageId}-${idx}`}
                      className={`flex items-start gap-2.5 rounded-[12px] px-3 py-2.5 transition-colors ${
                        item.status === "running"
                          ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/30"
                          : "bg-black/4 dark:bg-white/6"
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {item.status === "running" && (
                          <Loader2
                            size={15}
                            className="animate-spin text-[var(--accent)]"
                          />
                        )}
                        {item.status === "completed" && (
                          <CheckCircle2 size={15} className="text-[var(--green)]" />
                        )}
                        {item.status === "skipped" && (
                          <SkipForward size={15} className="text-[var(--orange)]" />
                        )}
                        {item.status === "failed" && (
                          <AlertCircle size={15} className="text-[var(--red)]" />
                        )}
                        {item.status === "pending" && (
                          <Circle size={15} className="text-[var(--text-tertiary)]" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                          {item.displayName}
                        </div>
                        <div className="truncate text-[11px] text-[var(--text-tertiary)]">
                          {item.message || item.fileName}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            </GlassCard>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
