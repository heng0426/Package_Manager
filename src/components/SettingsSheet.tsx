import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { FolderOpen, Monitor, Moon, Sun } from "lucide-react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import pkg from "../../package.json";
import { pickFolder } from "../lib/tauri";
import type { AppConfig, ArchiveAction, ThemeMode } from "../types";

interface SettingsSheetProps {
  open: boolean;
  repoPath: string;
  config: AppConfig;
  onClose: () => void;
  onSwitchRepo: (path: string) => void;
  onUpdateConfig: (next: AppConfig) => void;
}

export function SettingsSheet({
  open,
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
    <GlassDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <GlassDialogContent className="w-[min(31rem,calc(100%-2rem))]!">
        <GlassDialogTitle>设置</GlassDialogTitle>
        <GlassDialogDescription>
          管理软件仓库目录、便携解压路径与外观主题偏好。
        </GlassDialogDescription>

        <div className="-mx-[22px] mt-4 min-h-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-[22px] pt-1 pb-2">
          {/* Repo Path */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
              软件仓库目录
            </label>
            <div className="flex items-center gap-2">
              <div
                title={repoPath}
                className="flex h-8 min-w-0 flex-1 items-center truncate rounded-full bg-black/5 px-3.5 text-[12.5px] dark:bg-white/8"
              >
                <span className="truncate">{repoPath}</span>
              </div>
              <GlassButton
                size="sm"
                material="clear"
                onClick={() => void handlePickRepo()}
                icon={<FolderOpen />}
                iconPosition="start"
                className="px-3!"
              >
                更换
              </GlassButton>
            </div>
          </div>

          {/* Portable Extract Root */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
              便携压缩包默认解压目录
            </label>
            <div className="flex items-center gap-2">
              <GlassInput
                size="sm"
                value={config.portableExtractRoot}
                onValueChange={(val) =>
                  onUpdateConfig({ ...config, portableExtractRoot: val })
                }
                clearLabel="清空路径"
                aria-label="便携压缩包默认解压目录"
                className="min-w-0 flex-1"
              />
              <GlassButton
                size="sm"
                material="clear"
                onClick={() => void handlePickPortable()}
                icon={<FolderOpen />}
                iconPosition="start"
                className="px-3!"
              >
                选择
              </GlassButton>
            </div>
          </div>

          {/* Default Archive Action */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
              压缩包默认操作
            </label>
            <GlassTabs<ArchiveAction>
              aria-label="压缩包默认操作"
              size="sm"
              value={config.defaultArchiveAction}
              onValueChange={(key) =>
                onUpdateConfig({ ...config, defaultArchiveAction: key })
              }
              highlightClassName="bg-white dark:bg-[#232A38]"
              options={[
                { value: "open", label: "系统默认打开" },
                { value: "extract", label: "解压到便携目录" },
              ]}
            />
          </div>

          {/* Theme */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
              外观主题
            </label>
            <GlassTabs<ThemeMode>
              aria-label="外观主题"
              size="sm"
              value={config.theme}
              onValueChange={(key) =>
                onUpdateConfig({ ...config, theme: key })
              }
              highlightClassName="bg-white dark:bg-[#232A38]"
              options={[
                { value: "system", label: "跟随系统", icon: <Monitor /> },
                { value: "light", label: "浅色", icon: <Sun /> },
                { value: "dark", label: "深色", icon: <Moon /> },
              ]}
            />
          </div>

          <div className="flex items-center justify-between border-t border-current/10 pt-3 text-[12px] opacity-65">
            <span>Package Manager</span>
            <span className="tabular-nums font-semibold">V{appVersion}</span>
          </div>
        </div>

        <GlassDialogFooter>
          <GlassButton
            type="button"
            size="lg"
            material="tinted"
            onClick={onClose}
            className="bg-[#007AFF] text-white dark:bg-[#0A84FF]"
          >
            完成
          </GlassButton>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
}
