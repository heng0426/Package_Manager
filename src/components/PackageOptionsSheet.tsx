import { useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import type { ArchiveAction, PackageItem, PackageOverride } from "../types";
import { PackageIcon } from "./PackageIcon";

interface PackageOptionsSheetProps {
  pkg: PackageItem;
  initial: PackageOverride | undefined;
  defaultArchiveAction: ArchiveAction;
  portableExtractRoot: string;
  onClose: () => void;
  onSave: (overrideCfg: PackageOverride | null) => void;
}

const SILENT_PRESETS = ["/S", "/VERYSILENT", "/SILENT", "/qn", "/quiet"];

export function PackageOptionsSheet({
  pkg,
  initial,
  defaultArchiveAction,
  portableExtractRoot,
  onClose,
  onSave,
}: PackageOptionsSheetProps) {
  const [silentArgs, setSilentArgs] = useState(initial?.silentArgs ?? "");
  const [runAsAdmin, setRunAsAdmin] = useState(initial?.runAsAdmin ?? false);
  const [archiveAction, setArchiveAction] = useState<ArchiveAction>(
    initial?.archiveAction ?? defaultArchiveAction,
  );
  const [extractSubdir, setExtractSubdir] = useState(
    initial?.extractSubdir ?? pkg.displayName,
  );

  const handleSubmit = () => {
    const trimmedSilent = silentArgs.trim();
    const trimmedSubdir = extractSubdir.trim();
    const isArchive = pkg.kind === "archive";

    const empty =
      !trimmedSilent &&
      !runAsAdmin &&
      (!isArchive ||
        (archiveAction === defaultArchiveAction && trimmedSubdir === pkg.displayName));

    if (empty) {
      onSave(null);
    } else {
      onSave({
        silentArgs: trimmedSilent || null,
        runAsAdmin,
        archiveAction: isArchive ? archiveAction : null,
        extractSubdir: isArchive && trimmedSubdir ? trimmedSubdir : null,
      });
    }
    onClose();
  };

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
        className="w-full max-w-[440px] overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--bg-surface)]"
        style={{ boxShadow: "var(--shadow-float)" }}
      >
        <div className="flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <PackageIcon iconKey={pkg.iconKey} kind={pkg.kind} size="sm" />
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
                {pkg.displayName}
              </div>
              <div className="truncate text-[11.5px] text-[var(--text-tertiary)]">
                {pkg.fileName}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X size={14} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {pkg.kind === "installer" && (
            <>
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
                  静默安装参数（可选）
                </label>
                <input
                  type="text"
                  value={silentArgs}
                  onChange={(e) => setSilentArgs(e.target.value)}
                  placeholder="留空则正常打开安装向导"
                  className="h-9 w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SILENT_PRESETS.map((flag) => (
                    <button
                      key={flag}
                      type="button"
                      onClick={() => setSilentArgs(flag)}
                      className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium transition-colors ${
                        silentArgs === flag
                          ? "bg-[var(--accent)] text-white"
                          : "bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {flag}
                    </button>
                  ))}
                  {silentArgs && (
                    <button
                      type="button"
                      onClick={() => setSilentArgs("")}
                      className="rounded-full px-2 py-0.5 text-[11.5px] text-[var(--text-tertiary)] hover:text-[var(--red)]"
                    >
                      清空
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-[12px] bg-[var(--bg-canvas)] px-3.5 py-2.5">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  以管理员身份运行
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={runAsAdmin}
                  data-checked={runAsAdmin}
                  onClick={() => setRunAsAdmin((v) => !v)}
                  className="ios-switch"
                >
                  <span className="ios-switch-thumb" />
                </button>
              </div>
            </>
          )}

          {pkg.kind === "archive" && (
            <>
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
                  批量执行时的动作
                </label>
                <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-[var(--bg-surface-secondary)] p-1">
                  {(
                    [
                      { key: "open", label: "系统默认打开" },
                      { key: "extract", label: "解压到便携目录" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setArchiveAction(opt.key)}
                      className={`h-8 rounded-[7px] text-[12.5px] font-semibold transition-all ${
                        archiveAction === opt.key
                          ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
                  解压子目录名
                </label>
                <input
                  type="text"
                  value={extractSubdir}
                  onChange={(e) => setExtractSubdir(e.target.value)}
                  className="h-9 w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="mt-1.5 truncate text-[11.5px] text-[var(--text-tertiary)]">
                  {portableExtractRoot}\{extractSubdir || pkg.displayName}
                </div>
              </div>
            </>
          )}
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
            type="button"
            onClick={handleSubmit}
            className="h-8 rounded-[10px] bg-[var(--accent)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            保存
          </button>
        </div>
      </motion.div>
    </div>
  );
}
