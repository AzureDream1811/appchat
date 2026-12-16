import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronLeft,
  ImagePlus,
  LoaderCircle,
  LogOut,
  MessageSquare,
  Moon,
  Pencil,
  RotateCcw,
  Sun,
  Users,
  Wifi,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch } from "../../hooks/useAppDispatch";
import { useAppSelector } from "../../hooks/useAppSelector";
import { setTheme } from "../../store/slices/themeSlice";
import { useUpload } from "../../hooks/useUpload";
import {
  BANNER_GRADIENTS,
  getDefaultAvatarUrl,
  type UserProfileData,
} from "../../utils/profileStorage";

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  username: string;
  profile: UserProfileData;
  directCount: number;
  groupCount: number;
  onSaveProfile: (nextProfile: UserProfileData) => void;
  onLogout: () => void;
}

export default function UserProfileModal(props: UserProfileModalProps) {
  if (!props.isOpen) return null;

  return (
    <UserProfileModalContent
      key={`${props.username}-${props.profile.displayName}-${props.profile.avatarUrl}-${props.profile.bannerUrl}`}
      {...props}
    />
  );
}

function UserProfileModalContent({
  onClose,
  username,
  profile,
  directCount,
  groupCount,
  onSaveProfile,
  onLogout,
}: UserProfileModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<UserProfileData>(profile);
  const [uploadTarget, setUploadTarget] = useState<"avatar" | "banner" | null>(
    null,
  );
  const dispatch = useAppDispatch();
  const themeMode = useAppSelector((state) => state.theme.mode);
  const { startUpload, isUploading, progress } = useUpload();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function handleImageUpload(
    event: React.ChangeEvent<HTMLInputElement>,
    target: "avatar" | "banner",
  ) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn tệp hình ảnh hợp lệ.");
      return;
    }

    setUploadTarget(target);
    try {
      const result = await startUpload(
        target === "avatar" ? "avatars" : "banners",
        file,
      );
      if (!result.result || !result.url) {
        toast.error(result.message || "Tải ảnh lên thất bại.");
        return;
      }

      setDraft((prev) =>
        target === "avatar"
          ? { ...prev, avatarUrl: result.url }
          : { ...prev, bannerUrl: result.url },
      );
      setIsEditing(true);
      toast.success(
        target === "avatar"
          ? "Đã tải ảnh đại diện mới!"
          : "Đã tải ảnh bìa mới!",
      );
    } finally {
      setUploadTarget(null);
    }
  }

  function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const cleanedName = draft.displayName.trim() || username;
    const nextProfile: UserProfileData = {
      ...draft,
      displayName: cleanedName,
      bio: draft.bio.trim(),
    };
    onSaveProfile(nextProfile);
    setDraft(nextProfile);
    setIsEditing(false);
    toast.success("Đã cập nhật hồ sơ cá nhân!");
  }

  function handleCancelEdit() {
    setDraft(profile);
    setIsEditing(false);
  }

  const activeProfile = isEditing ? draft : profile;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => void handleImageUpload(event, "avatar")}
        />
        <input
          ref={bannerInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => void handleImageUpload(event, "banner")}
        />

        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2">
            {isEditing && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
                title="Quay lại"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {isEditing ? "Cập nhật thông tin cá nhân" : "Thông tin tài khoản"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
            title="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          className={`relative h-32 w-full bg-gradient-to-r ${activeProfile.bannerGradient}`}
        >
          {activeProfile.bannerUrl && (
            <img
              src={activeProfile.bannerUrl}
              alt="Ảnh bìa"
              className="h-full w-full object-cover"
            />
          )}
          <button
            type="button"
            disabled={isUploading}
            onClick={() => bannerInputRef.current?.click()}
            className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-black/45 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-black/65 disabled:opacity-50"
            title="Đổi ảnh bìa"
          >
            {uploadTarget === "banner" ? (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" />
            )}
            <span>Đổi ảnh bìa</span>
          </button>
        </div>

        <div className="px-5 pb-5">
          <div className="relative z-10 -mt-5 flex items-start gap-4">
            <div className="relative shrink-0">
              <img
                src={activeProfile.avatarUrl}
                alt={activeProfile.displayName}
                className="h-20 w-20 rounded-full border-4 border-white bg-slate-100 object-cover shadow-md"
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => avatarInputRef.current?.click()}
                className="absolute right-0 bottom-0 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-100 disabled:opacity-50"
                title="Đổi ảnh đại diện"
              >
                {uploadTarget === "avatar" ? (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin text-[#0068ff]" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="mt-5 flex min-h-15 min-w-0 flex-1 flex-col justify-center">
              <div className="flex items-center gap-1.5">
                <h4 className="truncate text-lg font-bold text-slate-900 dark:text-slate-100">
                  {activeProfile.displayName}
                </h4>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0068ff]"
                    title="Chỉnh sửa hồ sơ"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Đang hoạt động
              </p>
            </div>
          </div>

          {isUploading && (
            <p className="mt-2 text-xs font-medium text-[#0068ff]" role="status">
              Đang tải ảnh lên Cloudinary... {progress}%
            </p>
          )}

          {isEditing ? (
            <form onSubmit={handleSave} className="mt-4 space-y-4 border-t border-slate-100 pt-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Tên hiển thị
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={draft.displayName}
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      displayName: event.target.value,
                    }))
                  }
                  placeholder={username}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 focus:border-[#0068ff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068ff]/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Giới thiệu bản thân
                </label>
                <textarea
                  rows={2}
                  maxLength={160}
                  value={draft.bio}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, bio: event.target.value }))
                  }
                  placeholder="Viết vài dòng giới thiệu về bạn..."
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 focus:border-[#0068ff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0068ff]/20"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Màu nền ảnh bìa
                  </span>
                  {draft.bannerUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, bannerUrl: "" }))
                      }
                      className="text-xs font-medium text-[#0068ff] hover:underline"
                    >
                      Dùng màu nền
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {BANNER_GRADIENTS.map((item) => {
                    const selected =
                      !draft.bannerUrl &&
                      draft.bannerGradient === item.className;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            bannerUrl: "",
                            bannerGradient: item.className,
                          }))
                        }
                        className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-r ${item.className} transition-transform hover:scale-110 ${
                          selected ? "ring-2 ring-[#0068ff] ring-offset-2" : ""
                        }`}
                        title={item.label}
                      >
                        {selected && <Check className="h-3.5 w-3.5 text-white" />}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        avatarUrl: getDefaultAvatarUrl(username),
                      }))
                    }
                    className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    title="Khôi phục ảnh đại diện mặc định"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Avatar mặc định
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isUploading}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="rounded-xl bg-[#0068ff] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="mt-5 border-t border-slate-100 dark:border-slate-800 pt-4">
                <p className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">
                  Thông tin cá nhân
                </p>

                {profile.bio && (
                  <p className="mb-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm text-slate-700 dark:text-slate-200">
                    {profile.bio}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <MessageSquare className="h-4 w-4 text-[#0068ff]" />
                      <span>Trò chuyện 1-1</span>
                    </div>
                    <p className="mt-1.5 text-xl font-bold text-slate-800 dark:text-slate-100">
                      {directCount}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <Users className="h-4 w-4 text-[#0068ff]" />
                      <span>Nhóm tham gia</span>
                    </div>
                    <p className="mt-1.5 text-xl font-bold text-slate-800 dark:text-slate-100">
                      {groupCount}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-2 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Tên đăng nhập</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">{username}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Kết nối thời gian thực</span>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                      <Wifi className="h-3.5 w-3.5" />
                      WebSocket
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-500 dark:text-slate-400">Giao diện hiển thị</span>
                    <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
                      <button
                        type="button"
                        onClick={() => dispatch(setTheme("light"))}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                          themeMode === "light"
                            ? "bg-[#0068ff] text-white"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                        }`}
                      >
                        <Sun className="h-3.5 w-3.5" />
                        Sáng
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatch(setTheme("dark"))}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                          themeMode === "dark"
                            ? "bg-[#0068ff] text-white"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                        }`}
                      >
                        <Moon className="h-3.5 w-3.5" />
                        Tối
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-2 text-sm font-semibold text-[#0068ff] transition-colors hover:bg-blue-100"
                >
                  <Pencil className="h-4 w-4" />
                  Cập nhật
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-100"
                  >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
