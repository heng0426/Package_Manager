import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { motion } from "motion/react";
import { FolderOpen, X } from "lucide-react";
import pkg from "../../package.json";
import { pickFolder } from "../lib/tauri";
import type { AppConfig, ArchiveAction, ThemeMode } from "../types";

interface SettingsSheetProps {
  repoPath: string;
  config: AppConfig;
  onClose: () => void;
  onSwitchRepo: (path: string) => void;
  onUpdateConfig: (next: AppConfig) => void;
}

export function SettingsSheet({
  repoPath,
  config,
  onClose,
  onSwitchRepo,
  onUpdateConfig,
}: SettingsSheetProps) {
  const [appVersion, setAppVersion] = useState<string>(pkg.version);

  useEffect(() => {
    void getVersion().then(setAppVersion).catch(() => {});
  }, []);
  const handlePickRepo = async () => {
    const picked = await pickFolder("选择软件仓库根目录", repoPath);
    if (picked) onSwitchRepo(picked);
  };

  const handlePickPortable = async () => {
    const picked = await pickFolder(
      "选择便携软件默认解压根目录",
      config.portableExtractRoot,
    );
    if (picked) {
      onUpdateConfig({ ...config, portableExtractRoot: picked });
    }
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
        className="w-full max-w-[460px] overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--bg-surface)]"
        style={{ boxShadow: "var(--shadow-float)" }}
      >
        <div className="flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
          <h3 className="m-0 text-[15px] font-semibold text-[var(--text-primary)]">
            设置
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
          {/* Repo Path */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
              软件仓库目录
            </label>
            <div className="flex items-center gap-2">
              <div className="flex h-9 flex-1 items-center truncate rounded-[10px] bg-[var(--bg-canvas)] px-3 text-[12.5px] text-[var(--text-primary)]">
                {repoPath}
              </div>
              <button
                type="button"
                onClick={handlePickRepo}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--bg-surface-secondary)] px-3 text-[12.5px] font-semibold text-[var(--text-primary)] hover:opacity-85"
              >
                <FolderOpen size={14} />
                <span>更换</span>
              </button>
            </div>
          </div>

          {/* Portable Extract Root */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
              便携压缩包默认解压目录
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={config.portableExtractRoot}
                onChange={(e) =>
                  onUpdateConfig({ ...config, portableExtractRoot: e.target.value })
                }
                className="h-9 flex-1 rounded-[10px] border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-[12.5px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handlePickPortable}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--bg-surface-secondary)] px-3 text-[12.5px] font-semibold text-[var(--text-primary)] hover:opacity-85"
              >
                <FolderOpen size={14} />
                <span>选择</span>
              </button>
            </div>
          </div>

          {/* Default Archive Action */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
              压缩包默认操作
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-[var(--bg-surface-secondary)] p-1">
              {(
                [
                  { key: "open", label: "系统默认打开" },
                  { key: "extract", label: "解压到便携目录" },
                ] as Array<{ key: ArchiveAction; label: string }>
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    onUpdateConfig({ ...config, defaultArchiveAction: item.key })
                  }
                  className={`h-8 rounded-[7px] text-[12.5px] font-semibold transition-all ${
                    config.defaultArchiveAction === item.key
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Theme */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
              外观主题
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-[10px] bg-[var(--bg-surface-secondary)] p-1">
              {(
                [
                  { key: "system", label: "跟随系统" },
                  { key: "light", label: "浅色" },
                  { key: "dark", label: "深色" },
                ] as Array<{ key: ThemeMode; label: string }>
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onUpdateConfig({ ...config, theme: item.key })}
                  className={`h-8 rounded-[7px] text-[12.5px] font-semibold transition-all ${
                    config.theme === item.key
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-[var(--hairline)] pt-3 text-[12px] text-[var(--text-tertiary)]">
            <span>Package Manager</span>
            <span className="tabular-nums font-semibold text-[var(--text-secondary)]">
              V{appVersion}
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
