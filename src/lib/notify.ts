import { toast as heroToast } from "@heroui/react";
import { toast as glassToast } from "@/components/liquid-glass/glass-toast";
import type { UiStyle } from "@/types";

const UI_STYLE_STORAGE_KEY = "pkgmgr.uiStyle";

let currentUiStyle: UiStyle = "heroui";

export function setDocumentUiStyle(style: UiStyle) {
  currentUiStyle = style;
  document.documentElement.setAttribute("data-ui-style", style);
  try {
    localStorage.setItem(UI_STYLE_STORAGE_KEY, style);
  } catch {
    // ignore storage failures
  }
}

export function getCurrentUiStyle(): UiStyle {
  return currentUiStyle;
}

export function notifyToast(
  message: string,
  tone: "info" | "success" | "error" | "warning" = "info",
) {
  if (currentUiStyle === "glass") {
    if (tone === "success") glassToast.success(message);
    else if (tone === "error") glassToast.error(message);
    else glassToast.info(message);
    return;
  }

  if (tone === "success") {
    heroToast.success(message, { timeout: 2600 });
  } else if (tone === "error") {
    heroToast.danger(message, { timeout: 3800 });
  } else if (tone === "warning") {
    heroToast.warning(message, { timeout: 3200 });
  } else {
    heroToast.info(message, { timeout: 2800 });
  }
}
