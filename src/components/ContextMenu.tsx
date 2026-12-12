import { useRef } from "react";
import { Menu, MenuContent } from "@ui-sdk/react/menu";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import { SURFACE_CARD } from "@/components/liquid-glass/glass-popup";
import type { PackageItem } from "../types";
import {
  PackageMenuItems,
  type PackageActionHandlers,
} from "./PackageMenuItems";

interface ContextMenuProps extends PackageActionHandlers {
  menu: { x: number; y: number; pkg: PackageItem } | null;
  onClose: () => void;
}

export function ContextMenu({
  menu,
  onClose,
  ...actions
}: ContextMenuProps) {
  const lastMenuRef = useRef<{ x: number; y: number; pkg: PackageItem } | null>(
    null,
  );
  if (menu) lastMenuRef.current = menu;
  const active = menu ?? lastMenuRef.current;

  return (
    <Menu
      open={Boolean(menu)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <MenuContent
        data-glass-skip=""
        anchor={active ? { x: active.x, y: active.y } : undefined}
        side="bottom"
        align="start"
        sideOffset={4}
        render={
          <GlassCard
            {...SURFACE_CARD}
            className="min-w-52 overflow-visible! rounded-3xl! p-1.5 text-[13.5px] text-neutral-900 outline-none origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-[ending-style]:duration-100 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:scale-100! data-[glass-tone=dark]:text-white data-[glass-tone=dark]:[&_[data-destructive]]:text-red-400 data-[glass-tone=light]:text-neutral-900"
          />
        }
      >
        {active && (
          <div className="flex flex-col">
            <PackageMenuItems pkg={active.pkg} {...actions} />
          </div>
        )}
      </MenuContent>
    </Menu>
  );
}
