import { useMemo } from "react";
import { CheckCircle2, FolderOpen, Trash2 } from "lucide-react";
import {
  Button,
  Card,
  Chip,
  SearchField,
  Surface,
  Tooltip,
} from "@heroui/react";
import { formatDate, formatSize, kindLabel } from "@/lib/format";
import type { DuplicateGroup, PackageItem } from "@/types";
import { HeroPackageIcon } from "./HeroPrimitives";

interface HeroDuplicatesViewProps {
  groups: DuplicateGroup[];
  packageMap: Map<string, PackageItem>;
  search: string;
  onSearchChange: (val: string) => void;
  onTrashItems: (ids: string[]) => void;
  onRevealItem: (pkg: PackageItem) => void;
}

export function HeroDuplicatesView({
  groups,
  packageMap,
  search,
  onSearchChange,
  onTrashItems,
  onRevealItem,
}: HeroDuplicatesViewProps) {
  const resolvedGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups
      .filter((g) => {
        if (!q) return true;
        return (
          g.displayName.toLowerCase().includes(q) ||
          g.itemIds.some((id) => id.toLowerCase().includes(q))
        );
      })
      .map((group) => {
        const items = group.itemIds
          .map((id) => packageMap.get(id))
          .filter((p): p is PackageItem => Boolean(p));
        const outdated = items.slice(1);
        const reclaimBytes = outdated.reduce((sum, p) => sum + p.sizeBytes, 0);
        return { group, items, outdated, reclaimBytes };
      })
      .filter((entry) => entry.items.length >= 2);
  }, [groups, packageMap, search]);

  const totalOutdatedIds = useMemo(
    () => resolvedGroups.flatMap((g) => g.outdated.map((p) => p.id)),
    [resolvedGroups],
  );

  const totalReclaimBytes = useMemo(
    () => resolvedGroups.reduce((sum, g) => sum + g.reclaimBytes, 0),
    [resolvedGroups],
  );

  return (
    <div className="mx-auto max-w-[1140px] space-y-5 pb-8">
      {/* Audit Summary Bar */}
      <Card className="p-5">
        <Card.Header className="min-h-8 flex-row flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Card.Title className="text-[15px]">重复包清理审计</Card.Title>
            {resolvedGroups.length > 0 ? (
              <>
                <Chip
                  size="sm"
                  variant="soft"
                  color="warning"
                  className="font-mono tabular-nums"
                >
                  {resolvedGroups.length} 组重复 · {totalOutdatedIds.length} 个旧包
                </Chip>
                <span className="font-mono text-xs text-muted tabular-nums">
                  可释放 {formatSize(totalReclaimBytes)}
                </span>
              </>
            ) : (
              <Chip size="sm" variant="soft" color="success">
                无冗余文件
              </Chip>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <SearchField
              aria-label="筛选重复软件"
              variant="secondary"
              value={search}
              onChange={onSearchChange}
              className="w-52"
            >
              <SearchField.Group className="h-8.5">
                <SearchField.SearchIcon />
                <SearchField.Input
                  placeholder="筛选重复项..."
                  className="text-xs"
                />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>

            {totalOutdatedIds.length > 0 && (
              <Button
                size="sm"
                variant="danger-soft"
                onPress={() => onTrashItems(totalOutdatedIds)}
                className="[&_svg]:size-3.5"
              >
                <Trash2 />
                一键清理旧版（{totalOutdatedIds.length}）
              </Button>
            )}
          </div>
        </Card.Header>
      </Card>

      {resolvedGroups.length === 0 ? (
        <Card className="p-5">
          <Surface
            variant="secondary"
            className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-border py-14 text-center"
          >
            <CheckCircle2 className="size-8 text-success" strokeWidth={1.7} />
            <div className="text-[13.5px] font-medium text-foreground">
              {groups.length === 0
                ? "软件仓库整洁，未发现重复安装包"
                : "没有匹配的重复项"}
            </div>
          </Surface>
        </Card>
      ) : (
        <div className="space-y-4">
          {resolvedGroups.map(({ group, items, outdated, reclaimBytes }) => (
            <Card key={group.key} className="p-5">
              <Card.Header className="min-h-8 flex-row items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Card.Title className="truncate text-[15px]">
                    {group.displayName}
                  </Card.Title>
                  <Chip
                    size="sm"
                    variant="soft"
                    color="default"
                    className="shrink-0 font-mono tabular-nums"
                  >
                    {items.length} 个文件
                  </Chip>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="font-mono text-xs text-muted tabular-nums">
                    可释放 {formatSize(reclaimBytes)}
                  </span>
                  {outdated.length > 1 && (
                    <Button
                      size="sm"
                      variant="danger-soft"
                      onPress={() => onTrashItems(outdated.map((p) => p.id))}
                      className="[&_svg]:size-3.5"
                    >
                      <Trash2 />
                      清理本组旧包
                    </Button>
                  )}
                </div>
              </Card.Header>

              <Card.Content className="space-y-2 pt-2">
                {items.map((pkg, idx) => {
                  const isRecommended = idx === 0;
                  return (
                    <Surface
                      key={pkg.id}
                      variant="secondary"
                      className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 ${
                        isRecommended ? "ring-1 ring-success/35" : ""
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <HeroPackageIcon
                          iconKey={pkg.iconKey}
                          kind={pkg.kind}
                          size="sm"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex h-6 min-w-0 flex-nowrap items-center gap-2 overflow-hidden whitespace-nowrap">
                            <Tooltip>
                              <Tooltip.Trigger className="min-w-0 truncate">
                                <span className="font-mono text-[12.5px] font-medium text-foreground">
                                  {pkg.fileName}
                                </span>
                              </Tooltip.Trigger>
                              <Tooltip.Content>{pkg.fullPath}</Tooltip.Content>
                            </Tooltip>
                            {isRecommended && (
                              <Chip
                                size="sm"
                                variant="soft"
                                color="success"
                                className="shrink-0"
                              >
                                推荐保留
                              </Chip>
                            )}
                          </div>

                          <div className="flex h-4.5 min-w-0 flex-nowrap items-center gap-3 overflow-hidden whitespace-nowrap text-[11.5px] text-muted">
                            <span className="truncate">{pkg.categoryName}</span>
                            <span className="shrink-0 font-mono">
                              {kindLabel(pkg.extension)}
                            </span>
                            <span className="shrink-0 font-mono tabular-nums">
                              {formatSize(pkg.sizeBytes)}
                            </span>
                            <span className="shrink-0 font-mono tabular-nums">
                              {formatDate(pkg.modifiedAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Tooltip>
                          <Button
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            aria-label="在资源管理器中显示"
                            onPress={() => onRevealItem(pkg)}
                            className="text-muted hover:text-foreground [&_svg]:size-3.5"
                          >
                            <FolderOpen />
                          </Button>
                          <Tooltip.Content>所在目录</Tooltip.Content>
                        </Tooltip>

                        <Button
                          size="sm"
                          variant={isRecommended ? "secondary" : "danger-soft"}
                          onPress={() => onTrashItems([pkg.id])}
                          className="[&_svg]:size-3.5"
                        >
                          <Trash2 />
                          移入回收站
                        </Button>
                      </div>
                    </Surface>
                  );
                })}
              </Card.Content>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
