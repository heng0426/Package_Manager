import { useState } from "react";
import { motion } from "motion/react";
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
  X,
} from "lucide-react";
import type { DeployProfile } from "../types";

const ICONS = [
  { key: "sparkles", Comp: Sparkles },
  { key: "rocket", Comp: Rocket },
  { key: "code", Comp: Code2 },
  { key: "briefcase", Comp: Briefcase },
  { key: "image", Comp: Image },
  { key: "gamepad", Comp: Gamepad2 },
  { key: "wrench", Comp: Wrench },
];

interface ProfileEditorModalProps {
  initial?: DeployProfile;
  onClose: () => void;
  onSave: (name: string, icon: string) => void;
}

export function ProfileEditorModal({
  initial,
  onClose,
  onSave,
}: ProfileEditorModalProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? "sparkles");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed, icon);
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
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--bg-surface)]"
        style={{ boxShadow: "var(--shadow-float)" }}
      >
        <div className="flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
          <h3 className="m-0 text-[15px] font-semibold text-[var(--text-primary)]">
            {initial ? "编辑装机方案" : "新建装机方案"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)]"
          >
            <X size={14} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
              方案名称
            </label>
            <input
              autoFocus
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="如：重装必装、开发环境"
              className="h-9 w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
              图标
            </label>
            <div className="flex items-center gap-2">
              {ICONS.map(({ key, Comp }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIcon(key)}
                  className={`flex h-9 w-9 items-center justify-center rounded-[10px] transition-all ${
                    icon === key
                      ? "bg-[var(--accent)] text-white shadow-sm"
                      : "bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Comp size={16} />
                </button>
              ))}
            </div>
          </div>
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
            {initial ? "保存" : "创建"}
          </button>
        </div>
      </motion.form>
    </div>
  );
}

interface AddToProfileModalProps {
  profiles: DeployProfile[];
  packageIds: string[];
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
        className="w-full max-w-[380px] overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--bg-surface)]"
        style={{ boxShadow: "var(--shadow-float)" }}
      >
        <div className="flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
          <h3 className="m-0 text-[15px] font-semibold text-[var(--text-primary)]">
            加入装机方案（{packageIds.length} 项）
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)]"
          >
            <X size={14} />
          </button>
        </div>

        <div className="max-h-64 space-y-1.5 overflow-y-auto p-4">
          {profiles.map((p) => {
            const alreadyAll = packageIds.every((id) => p.items.includes(id));
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onAddToExisting(p.id, packageIds);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-[12px] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--accent-soft)]"
              >
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                  {p.name}
                </span>
                <span className="flex items-center gap-1.5 tabular-nums text-[12px] text-[var(--text-tertiary)]">
                  {alreadyAll && <Check size={14} className="text-[var(--green)]" />}
                  {p.items.length} 项
                </span>
              </button>
            );
          })}

          <div className="pt-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="或输入新方案名称"
                className="h-9 flex-1 rounded-[10px] border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="button"
                disabled={!newName.trim()}
                onClick={() => {
                  if (!newName.trim()) return;
                  onCreateAndAdd(newName.trim(), packageIds);
                  onClose();
                }}
                className="flex h-9 items-center gap-1 rounded-[10px] bg-[var(--accent)] px-3 text-[12.5px] font-semibold text-white disabled:opacity-40"
              >
                <Plus size={14} />
                <span>新建</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
