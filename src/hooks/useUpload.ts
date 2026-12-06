import { useRef, useState } from "react";
import {
  uploadAttachment,
  uploadMultipleAttachments,
} from "../services/storageService";
import { useAppSelector } from "./useAppSelector";

export function useUpload() {
  const isAuthenticated = useAppSelector((state) => Boolean(state.auth.user));
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const uploadInProgress = useRef(false);

  const startUpload = async (folder: string, file: File) => {
    if (!isAuthenticated) {
      return { result: false, message: "Vui lòng đăng nhập.", url: "" };
    }
    if (uploadInProgress.current) {
      return {
        result: false,
        message: "Một tiến trình upload khác đang chạy.",
        url: "",
      };
    }

    uploadInProgress.current = true;
    setIsUploading(true);
    setProgress(0);
    try {
      return await uploadAttachment(folder, file, setProgress);
    } finally {
      uploadInProgress.current = false;
      setIsUploading(false);
    }
  };

  const startMultipleUpload = async (
    folder: string,
    files: File[],
  ): Promise<{ result: boolean; message: string; urls: string[] }> => {
    if (!isAuthenticated) {
      return { result: false, message: "Vui lòng đăng nhập.", urls: [] };
    }
    if (uploadInProgress.current) {
      return {
        result: false,
        message: "Một tiến trình upload khác đang chạy.",
        urls: [],
      };
    }

    uploadInProgress.current = true;
    setIsUploading(true);
    setProgress(0);
    try {
      return await uploadMultipleAttachments(folder, files, setProgress);
    } finally {
      uploadInProgress.current = false;
      setIsUploading(false);
    }
  };

  return { progress, isUploading, startUpload, startMultipleUpload };
}
