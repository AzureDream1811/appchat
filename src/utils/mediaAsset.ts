import { toast } from "sonner";

export type MediaAssetType = "image" | "video" | "raw";

export interface MediaAsset {
  type: MediaAssetType;
  url: string;
  fileName: string;
}

export function getFileNameFromUrl(rawUrl: string): string {
  try {
    const pathname = new URL(rawUrl).pathname;
    const rawName = pathname.split("/").pop() ?? "Tải file";
    return decodeURIComponent(rawName);
  } catch {
    return "Tải file";
  }
}

export function getCloudinaryAsset(content: string): MediaAsset | null {
  try {
    const url = new URL(content.trim());
    if (
      url.protocol !== "https:" ||
      url.hostname !== "res.cloudinary.com"
    ) {
      return null;
    }

    const type = url.pathname.match(/\/(image|video|raw)\/upload\//)?.[1];
    if (type !== "image" && type !== "video" && type !== "raw") return null;

    return {
      type,
      url: url.href,
      fileName: getFileNameFromUrl(url.href),
    };
  } catch {
    return null;
  }
}

export async function downloadMediaAsset(
  url: string,
  fileName: string,
): Promise<void> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      let message = `Cloudinary từ chối tải file (HTTP ${response.status}).`;
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      message = body?.error?.message ?? message;
      toast.error(`Không thể tải "${fileName}": ${message}`);
      return;
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    toast.success(`Đang tải "${fileName}".`);
  } catch (error) {
    const newWindow = window.open(url, "_blank", "noopener,noreferrer");
    if (newWindow) {
      toast.warning(`Không tải trực tiếp được "${fileName}"; đã mở link mới.`);
      return;
    }

    const message =
      error instanceof Error ? error.message : "Lỗi tải file không xác định.";
    toast.error(`Không thể tải "${fileName}": ${message}`);
  }
}
