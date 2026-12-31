import type { DownloadItemConfig } from "./downloads.types";

export const DOWNLOADS_COPY = {
  SECTION_TITLE: "Apps & Extensions",
} as const;

export const DOWNLOAD_ITEMS: DownloadItemConfig[] = [
  {
    id: "extension",
    title: "Leadio Extension",
    description: "Capture WhatsApp Web leads directly into Leadio.",
    badgeText: "Chrome",
    href: "/downloads/leadio-extension.zip",
    fileName: "leadio-extension.zip",
    buttonText: "Download Extension",
    icon: "globe",
    iconBoxClassName: "bg-primary text-primary-foreground",
    buttonVariant: "default",
  },
  {
    id: "android-app",
    title: "Leadio Android App",
    description:
      "Install the APK for SIM calling, auto Ringing disposition & call recording sync.",
    badgeText: "Android APK",
    href: "/downloads/leadio-crm.apk",
    fileName: "leadio-crm.apk",
    buttonText: "Download APK",
    icon: "smartphone",
    iconBoxClassName: "bg-emerald-600 text-white",
    buttonVariant: "success",
  },
];
