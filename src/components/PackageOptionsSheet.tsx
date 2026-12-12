import { useEffect, useRef, useState } from "react";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from "@/components/liquid-glass/glass-button-group";
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import type { ArchiveAction, PackageItem, PackageOverride } from "../types";
import { PackageIcon } from "./PackageIcon";

interface PackageOptionsSheetProps {
  pkg: PackageItem | null;
  initial: PackageOverride | undefined;
  defaultArchiveAction: ArchiveAction;
  portableExtractRoot: string;
  onClose: () => void;
  onSave: (pkgId: string, overrideCfg: PackageOverride | null) => void;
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
  const [silentArgs, setSilentArgs] = useState("");
  const [runAsAdmin, setRunAsAdmin] = useState(false);
  const [archiveAction, setArchiveAction] =
    useState<ArchiveAction>(defaultArchiveAction);
  const [extractSubdir, setExtractSubdir] = useState("");

  const lastPkgRef = useRef<PackageItem | null>(null);
  if (pkg) lastPkgRef.current = pkg;

  useEffect(() => {
    if (!pkg) return;
    setSilentArgs(initial?.silentArgs ?? "");
    setRunAsAdmin(initial?.runAsAdmin ?? false);
    setArchiveAction(initial?.archiveAction ?? defaultArchiveAction);
    setExtractSubdir(initial?.extractSubdir ?? pkg.displayName);
  }, [pkg, initial, defaultArchiveAction]);

  const activePkg = pkg ?? lastPkgRef.current;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePkg) return;

    const trimmedSilent = silentArgs.trim();
    const trimmedSubdir = extractSubdir.trim();
    const isArchive = activePkg.kind === "archive";

    const empty =
      !trimmedSilent &&
      !runAsAdmin &&
      (!isArchive ||
        (archiveAction === defaultArchiveAction &&
          trimmedSubdir === activePkg.displayName));

    if (empty) {
      onSave(activePkg.id, null);
    } else {
      onSave(activePkg.id, {
        silentArgs: trimmedSilent || null,
        runAsAdmin,
        archiveAction: isArchive ? archiveAction : null,
        extractSubdir: isArchive && trimmedSubdir ? trimmedSubdir : null,
      });
    }
    onClose();
  };

  return (
    <GlassDialog
      open={Boolean(pkg)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <GlassDialogContent className="w-[min(30rem,calc(100%-2rem))]!">
        <div className="flex items-center gap-3">
          {activePkg && (
            <PackageIcon
              iconKey={activePkg.iconKey}
              kind={activePkg.kind}
              size="sm"
            />
          )}
          <div className="min-w-0 flex-1">
            <GlassDialogTitle className="truncate">
              {activePkg?.displayName}
            </GlassDialogTitle>
            <GlassDialogDescription className="mt-0.5! truncate text-[12px]!">
              {activePkg?.fileName}
            </GlassDialogDescription>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          {activePkg?.kind === "installer" && (
            <>
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
                  静默安装参数（可选）
                </label>
                <GlassInput
                  size="sm"
                  value={silentArgs}
                  onValueChange={setSilentArgs}
                  placeholder="留空则正常打开安装向导"
                  clearLabel="清空参数"
                  aria-label="静默安装参数"
                  className="w-full"
                />
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <GlassButtonGroup
                    size="sm"
                    material="clear"
                    aria-label="常用静默参数"
                  >
                    {SILENT_PRESETS.map((flag) => (
                      <GlassButtonGroupItem
                        key={flag}
                        onClick={() => setSilentArgs(flag)}
                        className={`px-2.5 text-[11.5px]! ${
                          silentArgs === flag
                            ? "text-[#007AFF]! dark:text-[#0A84FF]!"
                            : ""
                        }`}
                      >
                        {flag}
                      </GlassButtonGroupItem>
                    ))}
                    {silentArgs && (
                      <>
                        <GlassButtonGroupSeparator />
                        <GlassButtonGroupItem
                          onClick={() => setSilentArgs("")}
                          className="px-2.5 text-[11.5px]! text-rose-600 dark:text-rose-400"
                        >
                          清空
                        </GlassButtonGroupItem>
                      </>
                    )}
                  </GlassButtonGroup>
                </div>
              </div>

              <div className="pt-0.5">
                <Switch
                  size="sm"
                  color="#007AFF"
                  checked={runAsAdmin}
                  onChange={setRunAsAdmin}
                  label="以管理员身份运行"
                  description="安装或队列执行时请求提权运行"
                />
              </div>
            </>
          )}

          {activePkg?.kind === "archive" && (
            <>
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
                  批量执行时的动作
                </label>
                <GlassTabs<ArchiveAction>
                  aria-label="批量执行动作"
                  size="sm"
                  value={archiveAction}
                  onValueChange={setArchiveAction}
                  highlightClassName="bg-white dark:bg-[#232A38]"
                  options={[
                    { value: "open", label: "系统默认打开" },
                    { value: "extract", label: "解压到便携目录" },
                  ]}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-semibold opacity-70">
                  解压子目录名
                </label>
                <GlassInput
                  size="sm"
                  value={extractSubdir}
                  onValueChange={setExtractSubdir}
                  clearLabel="清空目录名"
                  aria-label="解压子目录名"
                  className="w-full"
                />
                <div className="mt-1.5 truncate text-[11.5px] opacity-60">
                  {portableExtractRoot}\{extractSubdir || activePkg.displayName}
                </div>
              </div>
            </>
          )}

          {activePkg &&
            activePkg.kind !== "installer" &&
            activePkg.kind !== "archive" && (
              <div className="py-2 text-[13px] opacity-70">
                当前类型（{activePkg.extension.toUpperCase()}）暂无额外启动参数配置。
              </div>
            )}

          <GlassDialogFooter>
            <GlassButton
              type="button"
              size="lg"
              material="clear"
              onClick={onClose}
            >
              取消
            </GlassButton>
            <GlassButton
              type="submit"
              size="lg"
              material="tinted"
              className="bg-[#007AFF] text-white dark:bg-[#0A84FF]"
            >
              保存
            </GlassButton>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  );
}
