import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  ArrowDownToLine,
  Copy,
  FolderOpen,
  Minus,
  Square,
  X,
} from "lucide-react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import pkg from "../../package.json";

interface TitleBarProps {
  repoPath: string | null;
  onRevealRepo: () => void;
}

export function TitleBar({ repoPath, onRevealRepo }: TitleBarProps) {
  const [maximized, setMaximized] = useState(false);
  const [appVersion, setAppVersion] = useState<string>(pkg.version);

  useEffect(() => {
    void getVersion().then(setAppVersion).catch(() => {});
  }, []);

  useEffect(() => {
    const win = getCurrentWindow();
    void win.isMaximized().then(setMaximized).catch(() => {});
    let unlisten: (() => void) | undefined;
    void win
      .onResized(() => {
        void win.isMaximized().then(setMaximized).catch(() => {});
      })
      .then((fn) => {
        unlisten = fn;
      });
    return () => {
      unlisten?.();
    };
  }, []);

  const handleMinimize = () => void getCurrentWindow().minimize();
  const handleToggleMax = () => void getCurrentWindow().toggleMaximize();
  const handleClose = () => void getCurrentWindow().close();

  const shortRepo = repoPath
    ? repoPath.replace(/\\+$/, "").split("\\").slice(-2).join("\\")
    : null;

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[var(--bg-sidebar)] px-3.5 backdrop-blur-xl">
      <div className="flex items-center gap-2.5">
        <div
          data-tauri-drag-region
          className="flex items-center gap-2.5 select-none"
        >
          <div
            data-tauri-drag-region
            className="flex h-6 w-6 items-center justify-center rounded-[7px] text-white shadow-sm"
            style={{
              background: "linear-gradient(180deg, #1A9EFF 0%, #006AFF 100%)",
            }}
          >
            <ArrowDownToLine size={13} strokeWidth={2.6} />
          </div>
          <span
            data-tauri-drag-region
            className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]"
          >
            软件仓库
          </span>
          <span
            data-tauri-drag-region
            className="tabular-nums rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-semibold leading-none text-[var(--accent)]"
          >
            V{appVersion}
          </span>
        </div>

        {shortRepo && (
          <GlassButton
            size="sm"
            material="clear"
            onClick={onRevealRepo}
            title={`打开目录：${repoPath}`}
            icon={<FolderOpen />}
            iconPosition="start"
            className="max-w-[260px] px-3! text-[12px]!"
          >
            <span className="truncate">{shortRepo}</span>
          </GlassButton>
        )}
      </div>

      <div data-tauri-drag-region className="flex-1 self-stretch" />

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={handleMinimize}
          aria-label="最小化"
          className="flex h-7 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-primary)]"
        >
          <Minus size={14} strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={handleToggleMax}
          aria-label={maximized ? "还原" : "最大化"}
          className="flex h-7 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-primary)]"
        >
          {maximized ? (
            <Copy size={12} strokeWidth={2} />
          ) : (
            <Square size={12} strokeWidth={2} />
          )}
        </button>
        <button
          type="button"
          onClick={handleClose}
          aria-label="关闭"
          className="flex h-7 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--red)] hover:text-white"
        >
          <X size={14} strokeWidth={2.2} />
        </button>
      </div>
    </header>
  );
}
