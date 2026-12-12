import { useEffect, useRef, useState } from "react";
import {
  Briefcase,
  Check,
  Code2,
  Gamepad2,
  Image,
  Plus,
  Rocket,
  Sparkles,
  Wrench,
} from "lucide-react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import type { DeployProfile } from "../types";

const ICONS = [
  { key: "sparkles", label: "星光", Comp: Sparkles },
  { key: "rocket", label: "火箭", Comp: Rocket },
  { key: "code", label: "代码", Comp: Code2 },
  { key: "briefcase", label: "办公", Comp: Briefcase },
  { key: "image", label: "影像", Comp: Image },
  { key: "gamepad", label: "游戏", Comp: Gamepad2 },
  { key: "wrench", label: "工具", Comp: Wrench },
] as const;

interface ProfileEditorModalProps {
  target: DeployProfile | "new" | null;
  onClose: () => void;
  onSave: (name: string, icon: string) => void;
}

export function ProfileEditorModal({
  target,
  onClose,
  onSave,
}: ProfileEditorModalProps) {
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

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed, icon);
    onClose();
  };

  return (
    <GlassDialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <GlassDialogContent>
        <GlassDialogTitle>
          {isEdit ? "编辑装机方案" : "新建装机方案"}
        </GlassDialogTitle>
        <GlassDialogDescription>
          配置装机方案名称与图标，方便按顺序批量部署软件。
        </GlassDialogDescription>

        <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
              方案名称
            </label>
            <GlassInput
              autoFocus
              size="sm"
              value={name}
              onValueChange={setName}
              placeholder="如：重装必装、开发环境"
              clearLabel="清空名称"
              aria-label="方案名称"
              className="w-full"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
              图标
            </label>
            <GlassTabs<string>
              aria-label="方案图标"
              size="md"
              value={icon}
              onValueChange={setIcon}
              highlightClassName="bg-white dark:bg-[#232A38]"
              options={ICONS.map(({ key, label, Comp }) => ({
                value: key,
                label: "",
                icon: <Comp />,
                "aria-label": label,
              }))}
            />
          </div>

          <GlassDialogFooter>
            <GlassDialogClose>取消</GlassDialogClose>
            <GlassDialogClose
              type="submit"
              variant="solid"
              disabled={!name.trim()}
            >
              {isEdit ? "保存" : "创建"}
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  );
}

interface AddToProfileModalProps {
  profiles: DeployProfile[];
  packageIds: string[] | null;
  onClose: () => void;
  onAddToExisting: (profileId: string, packageIds: string[]) => void;
  onCreateAndAdd: (name: string, packageIds: string[]) => void;
}

export function AddToProfileModal({
  profiles,
  packageIds,
  onClose,
  onAddToExisting,
  onCreateAndAdd,
}: AddToProfileModalProps) {
  const [newName, setNewName] = useState("");
  const lastIdsRef = useRef<string[]>([]);
  if (packageIds) lastIdsRef.current = packageIds;

  useEffect(() => {
    if (packageIds) setNewName("");
  }, [packageIds]);

  const activeIds = packageIds ?? lastIdsRef.current;

  return (
    <GlassDialog
      open={Boolean(packageIds)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <GlassDialogContent>
        <GlassDialogTitle>
          加入装机方案（{activeIds.length} 项）
        </GlassDialogTitle>
        <GlassDialogDescription>
          选择已有装机方案，或直接创建新方案并加入所选软件。
        </GlassDialogDescription>

        <div className="-mx-[22px] mt-3 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-[22px] py-1">
          {profiles.length === 0 ? (
            <div className="py-4 text-center text-[13px] opacity-60">
              暂无已有方案，请在下方输入名称新建
            </div>
          ) : (
            <div
              role="list"
              aria-label="已有装机方案"
              className="flex flex-col gap-1 rounded-[18px] bg-black/[0.045] p-1.5 dark:bg-white/[0.06]"
            >
              {profiles.map((p) => {
                const alreadyAll =
                  activeIds.length > 0 &&
                  activeIds.every((id) => p.items.includes(id));
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-glass-pick=""
                    onClick={() => {
                      onAddToExisting(p.id, activeIds);
                      onClose();
                    }}
                    className="flex h-9 w-full cursor-pointer items-center justify-between rounded-[12px] px-3 text-[13.5px] font-medium transition-colors outline-none hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
                  >
                    <span className="truncate font-semibold">{p.name}</span>
                    <span className="ml-2 flex shrink-0 items-center gap-1.5 tabular-nums text-[12px] opacity-65">
                      {alreadyAll && (
                        <Check size={14} className="text-[var(--green)]" />
                      )}
                      {p.items.length} 项
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2 pt-1">
          <GlassInput
            size="sm"
            value={newName}
            onValueChange={setNewName}
            placeholder="或输入新方案名称"
            clearLabel="清空"
            aria-label="新方案名称"
            className="min-w-0 flex-1"
          />
          <GlassButton
            size="sm"
            material="tinted"
            disabled={!newName.trim()}
            onClick={() => {
              if (!newName.trim()) return;
              onCreateAndAdd(newName.trim(), activeIds);
              onClose();
            }}
            icon={<Plus />}
            iconPosition="start"
            className="bg-[#007AFF] text-white dark:bg-[#0A84FF]"
          >
            新建
          </GlassButton>
        </div>

        <GlassDialogFooter>
          <GlassDialogClose>取消</GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
}
