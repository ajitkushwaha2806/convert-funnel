import { createElement } from "react";
import type { DownloadIconKey } from "./downloads.types";
import { Globe, Smartphone, type LucideIcon } from "lucide-react";

const DOWNLOAD_ICON_MAP: Record<DownloadIconKey, LucideIcon> = {
  globe: Globe,
  smartphone: Smartphone,
};

export function getDownloadItemIcon(iconKey: DownloadIconKey) {
  const Icon = DOWNLOAD_ICON_MAP[iconKey] ?? Globe;
  return createElement(Icon, { className: "size-4" });
}
