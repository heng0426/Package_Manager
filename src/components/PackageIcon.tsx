import { useState } from "react";
import { Archive, FileCode2, Package } from "lucide-react";
import { iconUrl } from "../lib/tauri";
import type { PackageKind } from "../types";

interface PackageIconProps {
  iconKey: string;
  kind: PackageKind;
  size?: "sm" | "md" | "lg";
}

const SIZE_MAP = {
  sm: { box: "w-9 h-9", img: "w-6 h-6", glyph: 17 },
  md: { box: "w-12 h-12", img: "w-8 h-8", glyph: 22 },
  lg: { box: "w-14 h-14", img: "w-10 h-10", glyph: 24 },
};

export function PackageIcon({ iconKey, kind, size = "md" }: PackageIconProps) {
  const [failed, setFailed] = useState(false);
  const s = SIZE_MAP[size];

  const fallbackBg =
    kind === "archive"
      ? "linear-gradient(145deg, #FFB340 0%, #FF8C00 100%)"
      : kind === "registry"
        ? "linear-gradient(145deg, #5AC8FA 0%, #007AFF 100%)"
        : "linear-gradient(145deg, #409CFF 0%, #0066E6 100%)";

  if (failed || kind === "archive" || kind === "registry") {
    return (
      <div
        className={`${s.box} ios-squircle flex shrink-0 items-center justify-center text-white shadow-sm`}
        style={{ background: fallbackBg }}
      >
        {kind === "archive" ? (
          <Archive size={s.glyph} strokeWidth={2} />
        ) : kind === "registry" ? (
          <FileCode2 size={s.glyph} strokeWidth={2} />
        ) : (
          <Package size={s.glyph} strokeWidth={2} />
        )}
      </div>
    );
  }

  return (
    <div
      className={`${s.box} ios-squircle flex shrink-0 items-center justify-center border border-[var(--hairline)] bg-[var(--bg-canvas)] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]`}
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
