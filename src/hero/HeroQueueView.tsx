import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Circle,
  FastForward,
  Loader2,
  Pause,
  Play,
  SkipForward,
  Square,
  Trash2,
} from "lucide-react";
import {
  Button,
  Card,
  Chip,
  ProgressBar,
  Separator,
  Surface,
  type ChipProps,
} from "@heroui/react";
import type { QueueItemStatus, QueueState } from "@/types";

interface HeroQueueViewProps {
  queue: QueueState;
  onPause: () => void;
  onResume: () => void;
  onSkip: () => void;
  onCancel: () => void;
  onClear: () => void;
  onGoLibrary: () => void;
}

function queueItemBadge(status: QueueItemStatus): {
  label: string;
  color: NonNullable<ChipProps["color"]>;
} {
  switch (status) {
    case "running":
      return { label: "执行中", color: "accent" };
    case "completed":
      return { label: "已完成", color: "success" };
    case "skipped":
      return { label: "已跳过", color: "warning" };
    case "failed":
      return { label: "失败", color: "danger" };
    default:
      return { label: "等待中", color: "default" };
  }
}

export function HeroQueueView({
  queue,
  onPause,
  onResume,
  onSkip,
  onCancel,
  onClear,
  onGoLibrary,
}: HeroQueueViewProps) {
  const total = queue.items.length;
  const completed = queue.items.filter((i) => i.status === "completed").length;
  const running = queue.items.filter((i) => i.status === "running").length;
  const skipped = queue.items.filter((i) => i.status === "skipped").length;
  const failed = queue.items.filter((i) => i.status === "failed").length;
  const finished = completed + skipped + failed;
  const pct = total > 0 ? Math.round((finished / total) * 100) : 0;

  const statusChip: { label: string; color: NonNullable<ChipProps["color"]> } =
    total === 0
      ? { label: "空闲", color: "default" }
      : queue.isRunning
        ? queue.isPaused
          ? { label: "已暂停", color: "warning" }
          : {
              label: queue.mode === "parallel" ? "并行启动中" : "顺序安装中",
              color: "accent",
            }
        : failed > 0
          ? { label: "存在失败项", color: "danger" }
          : { label: "全部完成", color: "success" };

  return (
    <div className="mx-auto grid max-w-[1140px] grid-cols-12 items-start gap-5 pb-8">
      {/* Left 7 cols: Pipeline Steps */}
      <Card className="col-span-12 p-5 lg:col-span-7">
        <Card.Header className="min-h-8 flex-row items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Card.Title className="shrink-0 text-[15px]">任务流水线</Card.Title>
            <Chip
              size="sm"
              variant="soft"
              color={statusChip.color}
              className="shrink-0"
            >
              {statusChip.label}
            </Chip>
          </div>
          <span className="shrink-0 font-mono text-xs text-muted tabular-nums">
            {finished} / {total}
          </span>
        </Card.Header>

        <Card.Content className="pt-2">
          {total === 0 ? (
            <Surface
              variant="secondary"
              className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-14 text-center"
            >
              <FastForward className="size-7 text-muted" strokeWidth={1.6} />
              <div className="text-[13px] font-medium text-muted">
                当前没有正在执行或历史记录的安装任务
              </div>
              <Button
                size="sm"
                variant="secondary"
                onPress={onGoLibrary}
                className="[&_svg]:size-3.5"
              >
                <ArrowLeft />
                前往软件库选择安装
              </Button>
            </Surface>
          ) : (
            <div className="space-y-2">
              {queue.items.map((item, idx) => {
                const badge = queueItemBadge(item.status);
                const isRunning = item.status === "running";
                return (
                  <Surface
                    key={`${item.packageId}-${idx}`}
                    variant="secondary"
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition-colors ${
                      isRunning ? "ring-1 ring-accent/50 bg-accent-soft/45" : ""
                    }`}
                  >
                    <span className="w-5 shrink-0 font-mono text-[11px] font-semibold text-muted tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>

                    <div className="shrink-0">
                      {isRunning && (
                        <Loader2 className="size-4 animate-spin text-accent" />
                      )}
                      {item.status === "completed" && (
                        <CheckCircle2 className="size-4 text-success" />
                      )}
                      {item.status === "skipped" && (
                        <SkipForward className="size-4 text-warning" />
                      )}
                      {item.status === "failed" && (
                        <AlertCircle className="size-4 text-danger" />
                      )}
                      {item.status === "pending" && (
                        <Circle className="size-4 text-muted/60" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex h-5 items-center gap-2">
                        <span className="truncate text-[13px] font-medium text-foreground">
                          {item.displayName}
                        </span>
                      </div>
                      <div className="h-4.5 truncate font-mono text-[11px] text-muted">
                        {item.message || item.fileName}
                      </div>
                    </div>

                    <Chip
                      size="sm"
                      variant="soft"
                      color={badge.color}
                      className="shrink-0"
                    >
                      {badge.label}
                    </Chip>
                  </Surface>
                );
              })}
            </div>
          )}
        </Card.Content>
      </Card>

      {/* Right 5 cols: Telemetry & Controls */}
      <Card className="col-span-12 p-5 lg:col-span-5">
        <Card.Header className="min-h-8 flex-row items-center justify-between gap-3">
          <Card.Title className="text-[15px]">执行控制</Card.Title>
          {total > 0 && (
            <Chip size="sm" variant="soft" color="default">
              {queue.mode === "parallel" ? "并行模式" : "顺序等待"}
            </Chip>
          )}
        </Card.Header>

        <Card.Content className="space-y-4 pt-2">
          <Surface variant="secondary" className="space-y-3 rounded-xl p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-muted">总完成进度</span>
              <span className="font-mono text-[24px] font-bold leading-none text-foreground tabular-nums">
                {pct}%
              </span>
            </div>

            <ProgressBar
              aria-label="安装队列总进度"
              value={pct}
              color={failed > 0 && !queue.isRunning ? "danger" : pct === 100 && total > 0 ? "success" : "accent"}
              size="sm"
              className="w-full"
            >
              <ProgressBar.Track className="bg-border/80">
                <ProgressBar.Fill />
              </ProgressBar.Track>
            </ProgressBar>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="rounded-lg bg-surface px-3 py-2">
                <div className="text-[11px] text-muted">已完成</div>
                <div
                  className={`mt-0.5 font-mono text-[15px] font-semibold tabular-nums ${
                    completed > 0 ? "text-success" : "text-muted"
                  }`}
                >
                  {completed}
                </div>
              </div>
              <div className="rounded-lg bg-surface px-3 py-2">
                <div className="text-[11px] text-muted">进行中</div>
                <div
                  className={`mt-0.5 font-mono text-[15px] font-semibold tabular-nums ${
                    running > 0 ? "text-accent" : "text-muted"
                  }`}
                >
                  {running}
                </div>
              </div>
              <div className="rounded-lg bg-surface px-3 py-2">
                <div className="text-[11px] text-muted">已跳过</div>
                <div
                  className={`mt-0.5 font-mono text-[15px] font-semibold tabular-nums ${
                    skipped > 0 ? "text-warning" : "text-muted"
                  }`}
                >
                  {skipped}
                </div>
              </div>
              <div className="rounded-lg bg-surface px-3 py-2">
                <div className="text-[11px] text-muted">失败</div>
                <div
                  className={`mt-0.5 font-mono text-[15px] font-semibold tabular-nums ${
                    failed > 0 ? "text-danger" : "text-muted"
                  }`}
                >
                  {failed}
                </div>
              </div>
            </div>
          </Surface>

          <Separator />

          {queue.isRunning ? (
            <div className="space-y-2">
              {queue.isPaused ? (
                <Button
                  size="sm"
                  variant="primary"
                  fullWidth
                  onPress={onResume}
                  className="[&_svg]:size-3.5"
                >
                  <Play fill="currentColor" />
                  继续执行队列
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth
                  onPress={onPause}
                  className="[&_svg]:size-3.5"
                >
                  <Pause />
                  暂停后续任务
                </Button>
              )}

              <div className="grid grid-cols-2 gap-2">
                {queue.mode === "sequential" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onPress={onSkip}
                    className="[&_svg]:size-3.5"
                  >
                    <SkipForward />
                    跳过当前
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="danger-soft"
                  onPress={onCancel}
                  className={`${
                    queue.mode === "sequential" ? "" : "col-span-2"
                  } [&_svg]:size-3.5`}
                >
                  <Square fill="currentColor" />
                  终止队列
                </Button>
              </div>
            </div>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              fullWidth
              isDisabled={total === 0}
              onPress={onClear}
              className="[&_svg]:size-3.5"
            >
              <Trash2 />
              清空队列记录
            </Button>
          )}
        </Card.Content>
      </Card>
    </div>
  );
}
