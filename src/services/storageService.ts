import { UploadLimit } from "../constants/UploadLimit";
import { convertImageToWebp } from "../utils/storageUtil";

type CloudinaryResourceType = "image" | "video";

interface UploadResult {
  result: boolean;
  message: string;
  url: string;
}

interface MultipleUploadResult {
  result: boolean;
  message: string;
  urls: string[];
}

interface CloudinaryResponse {
  secure_url?: string;
  error?: { message?: string };
}

interface PreparedFile {
  file: File | Blob;
  fileName: string;
  publicId: string;
  resourceType: CloudinaryResourceType;
  size: number;
}

const EXCLUDED_CONVERSION_FORMATS = new Set(["webp", "gif", "svg+xml"]);
let uploadSequence = 0;

function getCloudinaryConfig():
  | { cloudName: string; uploadPreset: string }
  | { error: string } {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

  if (!cloudName || !uploadPreset) {
    return {
      error:
        "Thiếu VITE_CLOUDINARY_CLOUD_NAME hoặc VITE_CLOUDINARY_UPLOAD_PRESET.",
    };
  }

  return { cloudName, uploadPreset };
}

function getResourceType(file: File): CloudinaryResourceType | null {
  const [type] = file.type.split("/");
  return type === "image" || type === "video" ? type : null;
}

function validateFile(file: File): string | null {
  const resourceType = getResourceType(file);
  if (!resourceType) return "Chỉ hỗ trợ hình ảnh và video.";
  if (file.size === 0) return "File không được để trống.";

  const limit =
    resourceType === "image" ? UploadLimit.IMAGE : UploadLimit.VIDEO;
  if (file.size > limit) {
    const label = resourceType === "image" ? "Hình ảnh" : "Video";
    return `${label} vượt quá giới hạn ${Math.round(limit / 1024 / 1024)} MB.`;
  }

  return null;
}

function sanitizeFileName(originalName: string): string {
  const lastDot = originalName.lastIndexOf(".");
  const nameWithoutExtension =
    lastDot > 0 ? originalName.substring(0, lastDot) : originalName;
  const cleanName =
    nameWithoutExtension.replace(/[^a-zA-Z0-9-_]/g, "_") || "upload";
  return `${cleanName}_${Date.now()}_${uploadSequence++}`;
}

async function prepareFile(file: File): Promise<PreparedFile> {
  const resourceType = getResourceType(file);
  if (!resourceType) throw new Error("Chỉ hỗ trợ hình ảnh và video.");

  const extension = file.type.split("/")[1]?.toLowerCase() ?? "";
  const publicId = sanitizeFileName(file.name);
  if (
    resourceType !== "image" ||
    EXCLUDED_CONVERSION_FORMATS.has(extension)
  ) {
    return {
      file,
      fileName: file.name,
      publicId,
      resourceType,
      size: file.size,
    };
  }

  try {
    const convertedFile = await convertImageToWebp(file);
    return {
      file: convertedFile,
      fileName: `${publicId}.webp`,
      publicId,
      resourceType,
      size: convertedFile.size,
    };
  } catch (error) {
    console.warn("Không chuyển được ảnh sang WebP; sẽ tải ảnh gốc.", error);
    return {
      file,
      fileName: file.name,
      publicId,
      resourceType,
      size: file.size,
    };
  }
}

function uploadToCloudinary(
  prepared: PreparedFile,
  folder: string,
  onProgress?: (percent: number) => void,
): Promise<UploadResult> {
  const config = getCloudinaryConfig();
  if ("error" in config) {
    return Promise.resolve({ result: false, message: config.error, url: "" });
  }

  const formData = new FormData();
  formData.append("file", prepared.file, prepared.fileName);
  formData.append("upload_preset", config.uploadPreset);
  formData.append("public_id", prepared.publicId);
  if (folder.trim()) formData.append("folder", folder.trim());

  const endpoint =
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}` +
    `/${prepared.resourceType}/upload`;

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", endpoint);
    request.responseType = "json";
    request.timeout = 120_000;

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onerror = () => reject(new Error("Không kết nối được Cloudinary."));
    request.onabort = () => reject(new Error("Upload đã bị hủy."));
    request.ontimeout = () => reject(new Error("Upload quá thời gian chờ."));
    request.onload = () => {
      const response = request.response as CloudinaryResponse | null;
      if (
        request.status >= 200 &&
        request.status < 300 &&
        typeof response?.secure_url === "string"
      ) {
        resolve({
          result: true,
          message: "Tải file lên thành công.",
          url: response.secure_url,
        });
        return;
      }

      resolve({
        result: false,
        message:
          response?.error?.message ??
          `Cloudinary từ chối upload (HTTP ${request.status}).`,
        url: "",
      });
    };

    request.send(formData);
  });
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Không thể tải file lên.";
}

export async function uploadAttachment(
  folder: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadResult> {
  const validationError = validateFile(file);
  if (validationError) {
    return { result: false, message: validationError, url: "" };
  }

  const config = getCloudinaryConfig();
  if ("error" in config) {
    return { result: false, message: config.error, url: "" };
  }

  try {
    const prepared = await prepareFile(file);
    return await uploadToCloudinary(prepared, folder, onProgress);
  } catch (error) {
    console.error("Cloudinary upload failed:", error);
    return { result: false, message: getErrorMessage(error), url: "" };
  }
}

export async function uploadMultipleAttachments(
  folder: string,
  files: File[],
  onProgress?: (percent: number) => void,
): Promise<MultipleUploadResult> {
  if (files.length === 0) {
    return { result: false, message: "Không có file để tải lên.", urls: [] };
  }

  const config = getCloudinaryConfig();
  if ("error" in config) {
    return { result: false, message: config.error, urls: [] };
  }

  const validFiles = files.filter((file) => !validateFile(file));
  if (validFiles.length === 0) {
    const reason = validateFile(files[0]);
    return {
      result: false,
      message: reason ?? "Không có file hợp lệ.",
      urls: [],
    };
  }

  const preparedFiles: PreparedFile[] = [];
  for (const file of validFiles) {
    preparedFiles.push(await prepareFile(file));
  }

  const completedProgress = preparedFiles.map(() => 0);
  const totalWeight = preparedFiles.reduce(
    (total, file) => total + Math.max(file.size, 1),
    0,
  );
  const reportProgress = (index: number, percent: number) => {
    completedProgress[index] = percent;
    const completedWeight = preparedFiles.reduce(
      (total, file, fileIndex) =>
        total + Math.max(file.size, 1) * (completedProgress[fileIndex] / 100),
      0,
    );
    onProgress?.(Math.round((completedWeight / totalWeight) * 100));
  };

  const results = await Promise.all(
    preparedFiles.map(async (prepared, index) => {
      try {
        return await uploadToCloudinary(prepared, folder, (percent) =>
          reportProgress(index, percent),
        );
      } catch (error) {
        console.error(`Upload failed for ${prepared.fileName}:`, error);
        return { result: false, message: getErrorMessage(error), url: "" };
      } finally {
        reportProgress(index, 100);
      }
    }),
  );

  const urls = results
    .filter((result) => result.result)
    .map((result) => result.url);
  const uploadFailures = results.filter((result) => !result.result);
  const invalidFileCount = files.length - validFiles.length;
  const details = [
    uploadFailures[0]?.message,
    invalidFileCount > 0
      ? `Bỏ qua ${invalidFileCount} file không hợp lệ.`
      : "",
  ].filter(Boolean);
  const message =
    urls.length === 0
      ? `Không tải lên được file nào. ${details.join(" ")}`
      : `Đã tải lên ${urls.length}/${files.length} file.` +
        (details.length > 0 ? ` ${details.join(" ")}` : "");

  return {
    result: urls.length > 0,
    message,
    urls,
  };
}

export function getThumbnail(url: string, width = 200): string {
  if (!url.includes("cloudinary.com")) return url;
  return url.replace("/upload/", `/upload/c_scale,w_${width},f_auto,q_auto/`);
}

export async function downloadImage(
  imageUrl: string,
  fileName: string,
): Promise<void> {
  let objectUrl: string | undefined;
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Tải ảnh thất bại (HTTP ${response.status}).`);
    }

    objectUrl = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (error) {
    console.error("Download failed:", error);
    throw error;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
