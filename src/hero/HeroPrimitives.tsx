import { useState } from "react";
import {
  Archive,
  Briefcase,
  Code2,
  FileCode2,
  Gamepad2,
  Image,
  Package,
  Rocket,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Switch } from "@heroui/react";
import { iconUrl } from "@/lib/tauri";
import type { PackageKind } from "@/types";

export const HERO_PROFILE_ICONS: Record<string, typeof Sparkles> = {
  sparkles: Sparkles,
  rocket: Rocket,
  code: Code2,
  briefcase: Briefcase,
  gamepad: Gamepad2,
  image: Image,
  wrench: Wrench,
};

export const HERO_PROFILE_ICON_OPTIONS = [
  { key: "sparkles", label: "星光", Comp: Sparkles },
  { key: "rocket", label: "火箭", Comp: Rocket },
  { key: "code", label: "代码", Comp: Code2 },
  { key: "briefcase", label: "办公", Comp: Briefcase },
  { key: "image", label: "影像", Comp: Image },
  { key: "gamepad", label: "游戏", Comp: Gamepad2 },
  { key: "wrench", label: "工具", Comp: Wrench },
] as const;

export function SettingSwitchRow({
  label,
  description,
  checked,
  isDisabled = false,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  isDisabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
      <div className="min-w-0 space-y-0.5">
        <div className="text-[13px] font-medium text-foreground">{label}</div>
        {description && (
          <div className="text-xs text-muted">{description}</div>
        )}
      </div>
      <Switch
        size="sm"
        aria-label={label}
        isSelected={checked}
        isDisabled={isDisabled}
        onChange={onChange}
        className="shrink-0"
      >
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
        </Switch.Content>
      </Switch>
    </div>
  );
}

const ICON_SIZES = {
  xs: { box: "size-7 rounded-lg", img: "size-4.5", glyph: 14 },
  sm: { box: "size-8 rounded-lg", img: "size-5", glyph: 15 },
  md: { box: "size-10 rounded-xl", img: "size-6", glyph: 18 },
  lg: { box: "size-12 rounded-xl", img: "size-7", glyph: 22 },
} as const;

export function HeroPackageIcon({
  iconKey,
  kind,
  size = "sm",
}: {
  iconKey: string;
  kind: PackageKind;
  size?: keyof typeof ICON_SIZES;
}) {
  const [failed, setFailed] = useState(false);
  const s = ICON_SIZES[size];

  if (failed || kind === "archive" || kind === "registry") {
    const toneClass =
      kind === "archive"
        ? "bg-warning-soft text-warning-soft-foreground border border-warning/20"
        : kind === "registry"
          ? "bg-accent-soft text-accent border border-accent/20"
          : "bg-surface-secondary text-muted border border-border/80";

    return (
      <div
        className={`${s.box} ${toneClass} flex shrink-0 items-center justify-center`}
      >
        {kind === "archive" ? (
          <Archive size={s.glyph} strokeWidth={1.9} />
        ) : kind === "registry" ? (
          <FileCode2 size={s.glyph} strokeWidth={1.9} />
        ) : (
          <Package size={s.glyph} strokeWidth={1.9} />
        )}
      </div>
    );
  }

  return (
    <div
      className={`${s.box} flex shrink-0 items-center justify-center border border-border/75 bg-surface-secondary`}
    >
      <img
        src={iconUrl(iconKey)}
        alt=""
        loading="lazy"
        draggable={false}
        onError={() => setFailed(true)}
        className={`${s.img} object-contain`}
      />
    </div>
  );
}
