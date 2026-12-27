import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  GripVertical,
  Pencil,
  Play,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import {
  Button,
  Card,
  Chip,
  Separator,
  Surface,
  Tooltip,
} from "@heroui/react";
import { formatSize, kindLabel } from "@/lib/format";
import type { DeployProfile, PackageItem, PackageOverride } from "@/types";
import {
  HERO_PROFILE_ICONS,
  HeroPackageIcon,
  SettingSwitchRow,
} from "./HeroPrimitives";

interface HeroProfileViewProps {
  profile: DeployProfile;
  packages: PackageItem[];
  overrides: Record<string, PackageOverride>;
  skipInstalled: boolean;
  onSkipInstalledChange: (val: boolean) => void;
  onDeploy: (mode: "sequential" | "parallel") => void;
  onReorder: (fromIdx: number, toIdx: number) => void;
  onRemoveItem: (pkgId: string) => void;
  onQuickAction: (pkg: PackageItem) => void;
  onEditProfile: () => void;
  onDeleteProfile: () => void;
  onGoLibrary: () => void;
}

export function HeroProfileView({
  profile,
  packages,
  overrides,
  skipInstalled,
  onSkipInstalledChange,
  onDeploy,
  onReorder,
  onRemoveItem,
  onQuickAction,
  onEditProfile,
  onDeleteProfile,
  onGoLibrary,
}: HeroProfileViewProps) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  const IconComp = HERO_PROFILE_ICONS[profile.icon] ?? Sparkles;

  const stats = useMemo(() => {
    const pending = packages.filter((p) => !p.installed);
    const target = skipInstalled ? pending : packages;
    const totalBytes = target.reduce((sum, p) => sum + p.sizeBytes, 0);
    const silentCount = target.filter((p) =>
      Boolean(overrides[p.id]?.silentArgs?.trim()),
    ).length;
    return {
      totalCount: packages.length,
      installedCount: packages.length - pending.length,
      pendingCount: pending.length,
      targetCount: target.length,
      totalBytes,
      silentCount,
    };
  }, [packages, overrides, skipInstalled]);

  return (
    <div className="mx-auto grid max-w-[1140px] grid-cols-12 items-start gap-5 pb-8">
      {/* Left 8 cols: Ordered Installation Checklist */}
      <Card className="col-span-12 p-5 lg:col-span-8">
        <Card.Header className="min-h-8 flex-row items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <IconComp className="size-3.5" />
            </div>
            <Card.Title className="truncate text-[15px]">
              {profile.name}
            </Card.Title>
            <Chip
              size="sm"
              variant="soft"
              color="default"
              className="shrink-0 font-mono tabular-nums"
            >
              {stats.totalCount} 项
            </Chip>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              onPress={onEditProfile}
              className="[&_svg]:size-3.5"
            >
              <Pencil />
              编辑
            </Button>
            <Button
              size="sm"
              variant="danger-soft"
              onPress={onDeleteProfile}
              className="[&_svg]:size-3.5"
            >
              <Trash2 />
              删除
            </Button>
          </div>
        </Card.Header>

        <Card.Content className="pt-2">
          {packages.length === 0 ? (
            <Surface
              variant="secondary"
              className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-14 text-center"
            >
              <div className="text-[13px] font-medium text-muted">
                当前方案尚未添加软件，可在软件库中勾选并加入方案
              </div>
              <Button
                size="sm"
                variant="secondary"
                onPress={onGoLibrary}
                className="[&_svg]:size-3.5"
              >
                <ArrowLeft />
                前往软件库添加
              </Button>
            </Surface>
          ) : (
            <div className="space-y-1.5">
              {packages.map((pkg, idx) => {
                const silentArgs = overrides[pkg.id]?.silentArgs?.trim() ?? "";
                const willSkip = skipInstalled && pkg.installed;
                const isTarget = overIdx === idx && dragIdx !== idx;

                return (
                  <Surface
                    key={pkg.id}
                    variant="secondary"
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (overIdx !== idx) setOverIdx(idx);
                    }}
                    onDragEnd={() => {
                      if (
                        dragIdx !== null &&
                        overIdx !== null &&
                        dragIdx !== overIdx
                      ) {
                        onReorder(dragIdx, overIdx);
                      }
                      setDragIdx(null);
                      setOverIdx(null);
                    }}
                    className={`flex h-13 items-center gap-2.5 rounded-xl px-3 transition-colors hover:bg-surface-tertiary/75 ${
                      isTarget ? "ring-2 ring-accent" : ""
                    } ${willSkip ? "opacity-65" : ""}`}
                  >
                    <div className="flex shrink-0 items-center gap-1 text-muted">
                      <GripVertical className="size-3.5 cursor-grab" />
                      <span className="w-5 text-center font-mono text-[11px] font-semibold tabular-nums">
                        {idx + 1}
                      </span>
                    </div>

                    <HeroPackageIcon
                      iconKey={pkg.iconKey}
                      kind={pkg.kind}
                      size="xs"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex h-5 min-w-0 flex-nowrap items-center gap-1.5 overflow-hidden whitespace-nowrap">
                        <span className="truncate text-[13px] font-medium text-foreground">
                          {pkg.displayName}
                        </span>
                        {pkg.version && (
                          <span className="shrink-0 font-mono text-[11px] text-muted tabular-nums">
                            {pkg.version}
                          </span>
                        )}
                        {silentArgs && (
                          <Chip
                            size="sm"
                            variant="soft"
                            color="accent"
                            className="shrink-0 font-mono text-[10.5px]"
                          >
                            {silentArgs}
                          </Chip>
                        )}
                      </div>
                      <div className="flex h-4 items-center gap-2 text-[11px] text-muted">
                        <span className="font-mono">
                          {kindLabel(pkg.extension)}
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatSize(pkg.sizeBytes)}
                        </span>
                        <span className="truncate">{pkg.categoryName}</span>
                      </div>
                    </div>

                    <Chip
                      size="sm"
                      variant="soft"
                      color={pkg.installed ? "success" : "default"}
                      className="shrink-0"
                    >
                      {pkg.installed ? "已装" : "待装"}
                    </Chip>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Tooltip>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          isDisabled={idx === 0}
                          aria-label="上移"
                          onPress={() => onReorder(idx, idx - 1)}
                          className="size-7 min-w-7 text-muted hover:text-foreground [&_svg]:size-3.5"
                        >
                          <ArrowUp />
                        </Button>
                        <Tooltip.Content>上移</Tooltip.Content>
                      </Tooltip>

                      <Tooltip>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          isDisabled={idx === packages.length - 1}
                          aria-label="下移"
                          onPress={() => onReorder(idx, idx + 1)}
                          className="size-7 min-w-7 text-muted hover:text-foreground [&_svg]:size-3.5"
                        >
                          <ArrowDown />
                        </Button>
                        <Tooltip.Content>下移</Tooltip.Content>
                      </Tooltip>

                      <Tooltip>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          aria-label={pkg.kind === "archive" ? "打开" : "安装"}
                          onPress={() => onQuickAction(pkg)}
                          className="size-7 min-w-7 text-muted hover:text-accent [&_svg]:size-3.5"
                        >
                          <Play fill="currentColor" />
                        </Button>
                        <Tooltip.Content>
                          {pkg.kind === "archive" ? "立即打开" : "立即安装"}
                        </Tooltip.Content>
                      </Tooltip>

                      <Tooltip>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          aria-label="移出方案"
                          onPress={() => onRemoveItem(pkg.id)}
                          className="size-7 min-w-7 text-muted hover:text-danger [&_svg]:size-3.5"
                        >
                          <Trash2 />
                        </Button>
                        <Tooltip.Content>移出此方案</Tooltip.Content>
                      </Tooltip>
                    </div>
                  </Surface>
                );
              })}
            </div>
          )}
        </Card.Content>
      </Card>

      {/* Right 4 cols: Deploy Execution Console */}
      <Card className="col-span-12 p-5 lg:col-span-4">
        <Card.Header className="min-h-8 flex-row items-center justify-between gap-3">
          <Card.Title className="text-[15px]">部署执行台</Card.Title>
          <Chip
            size="sm"
            variant="soft"
            color={
              stats.totalCount === 0
                ? "default"
                : stats.targetCount > 0
                  ? "accent"
                  : "success"
            }
            className="font-mono tabular-nums"
          >
            {stats.totalCount === 0
              ? "待添加"
              : stats.targetCount > 0
                ? `待执行 ${stats.targetCount}`
                : "全部已装"}
          </Chip>
        </Card.Header>

        <Card.Content className="space-y-4 pt-2">
          <Surface variant="secondary" className="grid grid-cols-2 gap-2 rounded-xl p-3">
            <div className="rounded-lg bg-surface px-2.5 py-2">
              <div className="text-[11px] text-muted">本次执行</div>
              <div
                className={`mt-0.5 font-mono text-[15px] font-semibold tabular-nums ${
                  stats.targetCount > 0 ? "text-accent" : "text-muted"
                }`}
              >
                {stats.targetCount} 项
              </div>
            </div>
            <div className="rounded-lg bg-surface px-2.5 py-2">
              <div className="text-[11px] text-muted">已装数量</div>
              <div
                className={`mt-0.5 font-mono text-[15px] font-semibold tabular-nums ${
                  stats.installedCount > 0 ? "text-success" : "text-muted"
                }`}
              >
                {stats.installedCount} 项
              </div>
            </div>
            <div className="rounded-lg bg-surface px-2.5 py-2">
              <div className="text-[11px] text-muted">静默参数</div>
              <div
                className={`mt-0.5 font-mono text-[15px] font-semibold tabular-nums ${
                  stats.silentCount > 0 ? "text-foreground" : "text-muted"
                }`}
              >
                {stats.silentCount} 项
              </div>
            </div>
            <div className="rounded-lg bg-surface px-2.5 py-2">
              <div className="text-[11px] text-muted">总计体积</div>
              <div
                className={`mt-0.5 font-mono text-[15px] font-semibold tabular-nums ${
                  stats.totalBytes > 0 ? "text-foreground" : "text-muted"
                }`}
              >
                {formatSize(stats.totalBytes)}
              </div>
            </div>
          </Surface>

          <SettingSwitchRow
            label="跳过已安装软件"
            description="仅部署当前系统尚未检测到的项目"
            checked={skipInstalled}
            onChange={onSkipInstalledChange}
          />

          <Separator />

          <div className="space-y-2">
            <Button
              size="sm"
              variant="primary"
              fullWidth
              isDisabled={stats.targetCount === 0}
              onPress={() => onDeploy("sequential")}
              className="[&_svg]:size-3.5"
            >
              <Play fill="currentColor" />
              一键顺序队列安装
            </Button>

            <Button
              size="sm"
              variant="secondary"
              fullWidth
              isDisabled={stats.targetCount === 0}
              onPress={() => onDeploy("parallel")}
              className="[&_svg]:size-3.5"
            >
              <Zap />
              全部同时打开
            </Button>
          </div>
        </Card.Content>
      </Card>
    </div>
  );
}
