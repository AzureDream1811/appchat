import { useEffect } from "react";
import { LogOut, MessageSquare, Users, Wifi, X } from "lucide-react";

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  username: string;
  directCount: number;
  groupCount: number;
  onLogout: () => void;
}

export default function UserProfileModal({
  isOpen,
  onClose,
  username,
  directCount,
  groupCount,
  onLogout,
}: UserProfileModalProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(username)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header trắng kiểu Zalo */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-base font-bold text-slate-900">
            Thông tin tài khoản
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
            title="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Ảnh bìa */}
        <div className="h-32 w-full bg-gradient-to-r from-[#0068ff] via-blue-500 to-sky-400" />

        {/* Avatar bên trái + Tên người dùng căn ngang bên phải */}
        <div className="px-5 pb-5">
          <div className="relative z-10 -mt-5 flex items-start gap-4">
            <div className="relative shrink-0">
              <img
                src={avatarUrl}
                alt={username}
                className="h-20 w-20 rounded-full border-4 border-white bg-slate-100 object-cover shadow-md"
              />
              <span className="absolute right-1 bottom-1 h-4 w-4 rounded-full border-2 border-white bg-emerald-500" />
            </div>

            <div className="mt-5 flex min-h-15 min-w-0 flex-1 flex-col justify-center">
              <h4 className="truncate text-lg font-bold text-slate-900">
                {username}
              </h4>
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Đang hoạt động
              </p>
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="mb-3 text-sm font-bold text-slate-800">
              Thông tin cá nhân
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <MessageSquare className="h-4 w-4 text-[#0068ff]" />
                  <span>Trò chuyện 1-1</span>
                </div>
                <p className="mt-1.5 text-xl font-bold text-slate-800">
                  {directCount}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Users className="h-4 w-4 text-[#0068ff]" />
                  <span>Nhóm tham gia</span>
                </div>
                <p className="mt-1.5 text-xl font-bold text-slate-800">
                  {groupCount}
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Tên người dùng</span>
                <span className="font-semibold text-slate-800">{username}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Kết nối thời gian thực</span>
                <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                  <Wifi className="h-3.5 w-3.5" />
                  WebSocket
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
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
      </div>
    </div>
  );
}
