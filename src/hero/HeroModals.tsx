import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Folder,
  FolderPlus,
  Plus,
  Trash2,
} from "lucide-react";
import {
  AlertDialog,
  Button,
  Chip,
  Input,
  Label,
  Modal,
  ScrollShadow,
  Surface,
  TextField,
  Tooltip,
} from "@heroui/react";
import type { CategoryInfo, DeployProfile, PackageItem } from "@/types";
import { HERO_PROFILE_ICON_OPTIONS } from "./HeroPrimitives";

export function HeroRenameModal({
  pkg,
  onClose,
  onConfirm,
}: {
  pkg: PackageItem | null;
  onClose: () => void;
  onConfirm: (pkg: PackageItem, newName: string) => void;
}) {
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
    <Modal.Backdrop
      isOpen={Boolean(pkg)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      variant="blur"
    >
      <Modal.Container placement="center">
        <Modal.Dialog className="w-[min(26rem,calc(100vw-2rem))] max-w-none">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>重命名文件</Modal.Heading>
            {activePkg && (
              <div className="truncate font-mono text-xs text-muted">
                {activePkg.fileName}
              </div>
            )}
          </Modal.Header>
          <form onSubmit={handleSubmit}>
            <Modal.Body className="py-2">
              <TextField
                fullWidth
                variant="secondary"
                value={name}
                onChange={setName}
              >
                <Label className="text-xs text-muted">新文件名</Label>
                <Input
                  autoFocus
                  variant="secondary"
                  className="h-9 font-mono text-[13px]"
                />
              </TextField>
            </Modal.Body>
            <Modal.Footer>
              <Button type="button" size="sm" variant="secondary" onPress={onClose}>
                取消
              </Button>
              <Button
                type="submit"
                size="sm"
                variant="primary"
                isDisabled={!name.trim()}
              >
                确定
              </Button>
            </Modal.Footer>
          </form>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export function HeroMoveCategoryModal({
  pkg,
  categories,
  onClose,
  onSelectCategory,
}: {
  pkg: PackageItem | null;
  categories: CategoryInfo[];
  onClose: () => void;
  onSelectCategory: (pkg: PackageItem, categoryId: string) => void;
}) {
  const lastPkgRef = useRef<PackageItem | null>(null);
  if (pkg) lastPkgRef.current = pkg;
  const activePkg = pkg ?? lastPkgRef.current;

  const targets = activePkg
    ? categories.filter((c) => c.id !== activePkg.categoryId)
    : [];

  return (
    <Modal.Backdrop
      isOpen={Boolean(pkg)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      variant="blur"
    >
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-[min(25rem,calc(100vw-2rem))] max-w-none">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>移动到分类</Modal.Heading>
            {activePkg && (
              <div className="truncate text-xs text-muted">
                {activePkg.displayName}
              </div>
            )}
          </Modal.Header>
          <Modal.Body className="py-1">
            {targets.length === 0 ? (
              <Surface
                variant="secondary"
                className="rounded-xl py-8 text-center text-xs text-muted"
              >
                暂无其他分类目录
              </Surface>
            ) : (
              <ScrollShadow className="max-h-72 space-y-1.5">
                {targets.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      if (!activePkg) return;
                      onSelectCategory(activePkg, cat.id);
                      onClose();
                    }}
                    className="flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-surface-secondary px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-tertiary"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Folder className="size-4 shrink-0 text-muted" />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-xs text-muted tabular-nums">
                      {cat.count}
                    </span>
                  </button>
                ))}
              </ScrollShadow>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button size="sm" variant="secondary" onPress={onClose}>
              取消
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export function HeroCreateCategoryModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (folderName: string) => void;
}) {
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
    <Modal.Backdrop
      isOpen={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      variant="blur"
    >
      <Modal.Container placement="center">
        <Modal.Dialog className="w-[min(25rem,calc(100vw-2rem))] max-w-none">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>新建分类目录</Modal.Heading>
          </Modal.Header>
          <form onSubmit={handleSubmit}>
            <Modal.Body className="py-2">
              <TextField
                fullWidth
                variant="secondary"
                value={name}
                onChange={setName}
              >
                <Label className="text-xs text-muted">文件夹名称</Label>
                <Input
                  autoFocus
                  variant="secondary"
                  placeholder="例如：10_设计工具"
                  className="h-9 text-[13px]"
                />
              </TextField>
            </Modal.Body>
            <Modal.Footer>
              <Button type="button" size="sm" variant="secondary" onPress={onClose}>
                取消
              </Button>
              <Button
                type="submit"
                size="sm"
                variant="primary"
                isDisabled={!name.trim()}
                className="[&_svg]:size-3.5"
              >
                <FolderPlus />
                创建
              </Button>
            </Modal.Footer>
          </form>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export function HeroProfileEditorModal({
  target,
  onClose,
  onSave,
}: {
  target: DeployProfile | "new" | null;
  onClose: () => void;
  onSave: (name: string, icon: string) => void;
}) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("sparkles");
  const lastIsEditRef = useRef(false);

  if (target !== null) {
    lastIsEditRef.current = target !== "new";
  }

  useEffect(() => {
    if (target === "new") {
      setName("");
      setIcon("sparkles");
    } else if (target) {
      setName(target.name);
      setIcon(target.icon || "sparkles");
    }
  }, [target]);

  const isEdit = target ? target !== "new" : lastIsEditRef.current;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed, icon);
    onClose();
  };

  return (
    <Modal.Backdrop
      isOpen={Boolean(target)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      variant="blur"
    >
      <Modal.Container placement="center">
        <Modal.Dialog className="w-[min(26rem,calc(100vw-2rem))] max-w-none">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>
              {isEdit ? "编辑装机方案" : "新建装机方案"}
            </Modal.Heading>
          </Modal.Header>
          <form onSubmit={handleSubmit}>
            <Modal.Body className="space-y-4 py-2">
              <TextField
                fullWidth
                variant="secondary"
                value={name}
                onChange={setName}
              >
                <Label className="text-xs text-muted">方案名称</Label>
                <Input
                  autoFocus
                  variant="secondary"
                  placeholder="例如：重装必装、开发环境"
                  className="h-9 text-[13px]"
                />
              </TextField>

              <div className="space-y-2">
                <Label className="text-xs text-muted">标识图标</Label>
                <div className="grid grid-cols-7 gap-1.5">
                  {HERO_PROFILE_ICON_OPTIONS.map(({ key, label, Comp }) => {
                    const selected = icon === key;
                    return (
                      <Tooltip key={key}>
                        <Tooltip.Trigger className="flex">
                          <button
                            type="button"
                            aria-label={label}
                            onClick={() => setIcon(key)}
                            className={`flex h-9 w-full cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                              selected
                                ? "border-accent bg-accent-soft text-accent"
                                : "border-border bg-surface-secondary text-muted hover:bg-surface-tertiary hover:text-foreground"
                            }`}
                          >
                            <Comp className="size-4" />
                          </button>
                        </Tooltip.Trigger>
                        <Tooltip.Content>{label}</Tooltip.Content>
                      </Tooltip>
                    );
                  })}
                </div>
              </div>
            </Modal.Body>
            <Modal.Footer>
              <Button type="button" size="sm" variant="secondary" onPress={onClose}>
                取消
              </Button>
              <Button
                type="submit"
                size="sm"
                variant="primary"
                isDisabled={!name.trim()}
              >
                {isEdit ? "保存" : "创建"}
              </Button>
            </Modal.Footer>
          </form>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export function HeroAddToProfileModal({
  profiles,
  packageIds,
  onClose,
  onAddToExisting,
  onCreateAndAdd,
}: {
  profiles: DeployProfile[];
  packageIds: string[] | null;
  onClose: () => void;
  onAddToExisting: (profileId: string, packageIds: string[]) => void;
  onCreateAndAdd: (name: string, packageIds: string[]) => void;
}) {
  const [newName, setNewName] = useState("");
  const lastIdsRef = useRef<string[]>([]);
  if (packageIds) lastIdsRef.current = packageIds;

  useEffect(() => {
    if (packageIds) setNewName("");
  }, [packageIds]);

  const activeIds = packageIds ?? lastIdsRef.current;

  return (
    <Modal.Backdrop
      isOpen={Boolean(packageIds)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      variant="blur"
    >
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-[min(26rem,calc(100vw-2rem))] max-w-none">
          <Modal.CloseTrigger />
          <Modal.Header>
            <div className="flex items-center gap-2">
              <Modal.Heading>加入装机方案</Modal.Heading>
              <Chip
                size="sm"
                variant="soft"
                color="accent"
                className="font-mono tabular-nums"
              >
                {activeIds.length} 项
              </Chip>
            </div>
          </Modal.Header>

          <Modal.Body className="space-y-3 py-1">
            {profiles.length === 0 ? (
              <Surface
                variant="secondary"
                className="rounded-xl py-6 text-center text-xs text-muted"
              >
                暂无已有方案，请在下方直接输入名称创建
              </Surface>
            ) : (
              <ScrollShadow className="max-h-56 space-y-1.5">
                {profiles.map((p) => {
                  const alreadyAll =
                    activeIds.length > 0 &&
                    activeIds.every((id) => p.items.includes(id));
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onAddToExisting(p.id, activeIds);
                        onClose();
                      }}
                      className="flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-surface-secondary px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-tertiary"
                    >
                      <span className="truncate">{p.name}</span>
                      <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs text-muted tabular-nums">
                        {alreadyAll && <Check className="size-3.5 text-success" />}
                        {p.items.length} 项
                      </span>
                    </button>
                  );
                })}
              </ScrollShadow>
            )}

            <div className="flex items-center gap-2 pt-1">
              <TextField
                fullWidth
                variant="secondary"
                value={newName}
                onChange={setNewName}
                aria-label="新方案名称"
                className="min-w-0 flex-1"
              >
                <Input
                  variant="secondary"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newName.trim()) {
                      onCreateAndAdd(newName.trim(), activeIds);
                      onClose();
                    }
                  }}
                  placeholder="或输入新方案名称..."
                  className="h-9 text-[13px]"
                />
              </TextField>
              <Button
                size="sm"
                variant="primary"
                isDisabled={!newName.trim()}
                onPress={() => {
                  if (!newName.trim()) return;
                  onCreateAndAdd(newName.trim(), activeIds);
                  onClose();
                }}
                className="h-9 shrink-0 [&_svg]:size-3.5"
              >
                <Plus />
                新建并加入
              </Button>
            </div>
          </Modal.Body>

          <Modal.Footer>
            <Button size="sm" variant="secondary" onPress={onClose}>
              取消
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export function HeroConfirmAlertDialog({
  open,
  title,
  description,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog.Backdrop
      isOpen={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      variant="blur"
    >
      <AlertDialog.Container placement="center">
        <AlertDialog.Dialog className="w-[min(24rem,calc(100vw-2rem))] max-w-none">
          <AlertDialog.Header className="gap-3">
            <AlertDialog.Icon className="bg-danger-soft text-danger-soft-foreground">
              {confirmLabel.includes("回收站") ? (
                <Trash2 className="size-5" />
              ) : (
                <AlertTriangle className="size-5" />
              )}
            </AlertDialog.Icon>
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body className="text-[13px] leading-relaxed text-muted">
            {description}
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button size="sm" variant="secondary" onPress={onCancel}>
              取消
            </Button>
            <Button size="sm" variant="danger" onPress={onConfirm}>
              {confirmLabel}
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
