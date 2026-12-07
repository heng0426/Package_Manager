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
    (i) => i.status === "completed" || i.status === "skipped" || i.status === "failed",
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
            className="ios-glass fixed bottom-3 right-3 top-14 z-50 flex w-[360px] flex-col overflow-hidden rounded-[20px] border border-[var(--border)]"
            style={{ boxShadow: "var(--shadow-float)" }}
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
              <button
                type="button"
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X size={14} />
              </button>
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
                      {queue.isPaused ? (
                        <button
                          type="button"
                          onClick={onResume}
                          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--accent)] text-[12px] font-semibold text-white hover:bg-[var(--accent-hover)]"
                        >
                          <Play size={12} fill="currentColor" />
                          <span>继续</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onPause}
                          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--bg-surface-secondary)] text-[12px] font-semibold text-[var(--text-primary)] hover:opacity-90"
                        >
                          <Pause size={12} />
                          <span>暂停</span>
                        </button>
                      )}

                      {queue.mode === "sequential" && (
                        <button
                          type="button"
                          onClick={onSkip}
                          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--bg-surface-secondary)] text-[12px] font-semibold text-[var(--text-primary)] hover:opacity-90"
                        >
                          <SkipForward size={12} />
                          <span>跳过当前</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={onCancel}
                        className="flex h-8 items-center justify-center gap-1 rounded-[10px] bg-[var(--red-soft)] px-3 text-[12px] font-semibold text-[var(--red)] hover:opacity-90"
                      >
                        <Square size={11} fill="currentColor" />
                        <span>终止</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={onClear}
                      className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[10px] bg-[var(--bg-surface-secondary)] text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Trash2 size={13} />
                      <span>清空记录</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Queue Items */}
            <div className="flex-1 overflow-y-auto px-3 py-2.5">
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
                          : "bg-[var(--bg-surface)]/80"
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
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
