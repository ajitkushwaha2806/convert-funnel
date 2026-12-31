export type DownloadIconKey = "globe" | "smartphone";

export type DownloadButtonVariant = "default" | "success";

export interface DownloadItemConfig {
  id: string;
  title: string;
  description: string;
  badgeText: string;
  href: string;
  fileName: string;
  buttonText: string;
  icon: DownloadIconKey;
  iconBoxClassName: string;
  buttonVariant: DownloadButtonVariant;
}

export interface DownloadCardProps {
  item: DownloadItemConfig;
}
