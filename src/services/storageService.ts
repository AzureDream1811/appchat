import { UploadLimit } from "../constants/UploadLimit";
import { convertImageToWebp } from "../utils/storageUtil";

type ResourceType = "image" | "video" | "raw";

interface UploadResult {
  result: boolean;
  message: string;
  url: string;
}

interface CloudinaryResponse {
  secure_url?: string;
  error?: { message?: string };
}

interface PreparedUpload {
  file: File | Blob;
  fileName: string;
  publicId: string;
  resourceType: ResourceType;
}

const imageFormatsNotConverted = ["webp", "gif", "svg+xml"];
let uploadCount = 0;

function getResourceType(file: File): ResourceType {
  const type = file.type.split("/")[0];
  return type === "image" || type === "video" ? type : "raw";
}

function getCloudinarySettings() {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Thiếu VITE_CLOUDINARY_CLOUD_NAME hoặc VITE_CLOUDINARY_UPLOAD_PRESET.",
    );
  }

  return { cloudName, uploadPreset };
}

function validateFile(file: File): string | null {
  const resourceType = getResourceType(file);
  if (file.size === 0) return "File không được để trống.";

  const limit =
    resourceType === "image"
      ? UploadLimit.IMAGE
      : resourceType === "video"
        ? UploadLimit.VIDEO
        : UploadLimit.FILE;
  if (file.size > limit) {
    return `File vượt quá giới hạn ${limit / 1024 / 1024} MB.`;
  }

  return null;
}

function makePublicId(fileName: string, includeExtension: boolean): string {
  const extensionIndex = fileName.lastIndexOf(".");
  const name =
    extensionIndex > 0 ? fileName.slice(0, extensionIndex) : fileName;
  const safeName = name.replace(/[^a-zA-Z0-9-_]/g, "_") || "upload";
  const extension =
    includeExtension && extensionIndex > 0
      ? fileName.slice(extensionIndex + 1).replace(/[^a-zA-Z0-9]/g, "")
      : "";
  const publicId = `${safeName}_${Date.now()}_${uploadCount++}`;
  return extension ? `${publicId}.${extension}` : publicId;
}

async function prepareUpload(file: File): Promise<PreparedUpload> {
  const resourceType = getResourceType(file);
  const extension = file.type.split("/")[1]?.toLowerCase() ?? "";
  const publicId = makePublicId(file.name, resourceType === "raw");

  if (
    resourceType !== "image" ||
    imageFormatsNotConverted.includes(extension)
  ) {
    return { file, fileName: file.name, publicId, resourceType };
  }

  try {
    const webp = await convertImageToWebp(file);
    return {
      file: webp,
      fileName: `${publicId}.webp`,
      publicId,
      resourceType,
    };
  } catch (error) {
    console.warn("Không chuyển được ảnh sang WebP; sẽ tải ảnh gốc.", error);
    return { file, fileName: file.name, publicId, resourceType };
  }
}

function uploadToCloudinary(
  prepared: PreparedUpload,
  folder: string,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const { cloudName, uploadPreset } = getCloudinarySettings();
  const formData = new FormData();
  formData.append("file", prepared.file, prepared.fileName);
  formData.append("upload_preset", uploadPreset);
  formData.append("public_id", prepared.publicId);
  if (folder.trim()) formData.append("folder", folder.trim());

  const url =
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}` +
    `/${prepared.resourceType}/upload`;

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.responseType = "json";
    request.timeout = 120_000;

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onerror = () => reject(new Error("Không kết nối được Cloudinary."));
    request.ontimeout = () => reject(new Error("Upload quá thời gian chờ."));
    request.onabort = () => reject(new Error("Upload đã bị hủy."));
    request.onload = () => {
      const response = request.response as CloudinaryResponse | null;
      if (
        request.status >= 200 &&
        request.status < 300 &&
        response?.secure_url
      ) {
        onProgress?.(100);
        resolve(response.secure_url);
      } else {
        reject(
          new Error(
            response?.error?.message ??
              `Cloudinary từ chối upload (HTTP ${request.status}).`,
          ),
        );
      }
    };

    request.send(formData);
  });
}

function failure(message: string): UploadResult {
  return { result: false, message, url: "" };
}

export async function uploadAttachment(
  folder: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadResult> {
  const validationError = validateFile(file);
  if (validationError) return failure(validationError);

  try {
    const prepared = await prepareUpload(file);
    const url = await uploadToCloudinary(prepared, folder, onProgress);
    return { result: true, message: "Tải file lên thành công.", url };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Không thể tải file lên.";
    console.error("Cloudinary upload failed:", error);
    return failure(message);
  }
}

export async function uploadMultipleAttachments(
  folder: string,
  files: File[],
  onProgress?: (percent: number) => void,
): Promise<{ result: boolean; message: string; urls: string[] }> {
  if (files.length === 0) {
    return { result: false, message: "Không có file để tải lên.", urls: [] };
  }

  const progressByFile = files.map(() => 0);
  const totalSize = files.reduce((total, file) => total + file.size, 0);
  const reportProgress = (index: number, fileProgress: number) => {
    progressByFile[index] = fileProgress;
    const uploadedSize = files.reduce(
      (total, file, fileIndex) =>
        total + file.size * (progressByFile[fileIndex] / 100),
      0,
    );
    const progress =
      totalSize === 0
        ? progressByFile.reduce((sum, value) => sum + value, 0) /
          files.length
        : (uploadedSize / totalSize) * 100;
    onProgress?.(Math.round(progress));
  };

  const results = await Promise.all(
    files.map(async (file, index) => {
      const result = await uploadAttachment(folder, file, (progress) =>
        reportProgress(index, progress),
      );
      reportProgress(index, 100);
      return result;
    }),
  );
  const urls = results
    .filter((result) => result.result)
    .map((result) => result.url);
  const firstError = results.find((result) => !result.result)?.message;
  const errorDetails =
    urls.length < files.length && firstError ? ` ${firstError}` : "";
  const message =
    urls.length > 0
      ? `Đã tải lên ${urls.length}/${files.length} file thành công.${errorDetails}`
      : firstError ?? "Không thể tải file lên.";

  return { result: urls.length > 0, message, urls };
}
