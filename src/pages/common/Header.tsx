import { useNavigate } from "react-router-dom";
import { MessageSquare, Users, CheckSquare, Settings, LogOut, Sun, Moon } from "lucide-react";
import { useAppDispatch } from "../../hooks/useAppDispatch";
import { useAppSelector } from "../../hooks/useAppSelector";
import { clearSession } from "../../store/slices/authSlice";
import { toggleTheme } from "../../store/slices/themeSlice";
import { socket } from "../../services/socket";

interface SidebarNavProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  onOpenProfile?: () => void;
  onLogout?: () => void;
}


export default function SidebarNav({
  activeTab = "messages",
  onTabChange,
  onOpenProfile,
  onLogout,
}: SidebarNavProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const user = useAppSelector((state) => state.auth.user);
  const profile = useAppSelector((state) => state.auth.profile);
  const themeMode = useAppSelector((state) => state.theme.mode);
  const username = user ?? "User";
  const displayName = profile?.displayName || username;
  const avatarUrl = profile?.avatarUrl;

  const firstLetter = displayName.charAt(0).toUpperCase();

  function handleLogout() {
    if (onLogout) {
      onLogout();
      return;
    }
    if (window.confirm("Bạn có chắc chắn muốn đăng xuất không?")) {
      void socket.request<string>("LOGOUT")
        .then(() => {
          dispatch(clearSession());
          navigate("/login");
        })
        .catch((error: unknown) => {
          console.error(error);
          dispatch(clearSession());
          navigate("/login");
        });
    }
  }

  return (
    <aside className="w-16 h-full bg-[#0068ff] dark:bg-slate-950 dark:border-r dark:border-slate-800 flex flex-col items-center justify-between py-4 text-white shrink-0 select-none transition-colors">
      
      <div className="flex flex-col items-center gap-6">
        <button
          type="button"
          onClick={onOpenProfile}
          className="relative group cursor-pointer"
          title={`Tài khoản: ${displayName} (Nhấn để xem hồ sơ)`}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="w-11 h-11 rounded-full bg-white/20 border-2 border-white/40 object-cover hover:scale-105 transition-transform shadow-md"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-white/20 border-2 border-white/40 flex items-center justify-center font-bold text-lg hover:scale-105 transition-transform shadow-md">
              {firstLetter}
            </div>
          )}
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-[#0068ff] rounded-full"></span>
        </button>

        <nav className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onTabChange?.("messages")}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
              activeTab === "messages"
                ? "bg-white/25 shadow-inner font-bold"
                : "hover:bg-white/10 text-white/80 hover:text-white"
            }`}
            title="Tin nhắn"
          >
            <MessageSquare className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={() => onTabChange?.("contacts")}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
              activeTab === "contacts"
                ? "bg-white/25 shadow-inner font-bold"
                : "hover:bg-white/10 text-white/80 hover:text-white"
            }`}
            title="Danh bạ"
          >
            <Users className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={() => onTabChange?.("todos")}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
              activeTab === "todos"
                ? "bg-white/25 shadow-inner font-bold"
                : "hover:bg-white/10 text-white/80 hover:text-white"
            }`}
            title="Công việc"
          >
            <CheckSquare className="w-6 h-6" />
          </button>
        </nav>
      </div>

      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => dispatch(toggleTheme())}
          className="w-11 h-11 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          title={themeMode === "dark" ? "Chuyển sang chế độ Sáng" : "Chuyển sang chế độ Tối"}
        >
          {themeMode === "dark" ? (
            <Sun className="w-5 h-5 text-amber-300" />
          ) : (
            <Moon className="w-5 h-5" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenProfile}
          className="w-11 h-11 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          title="Thông tin tài khoản"
        >
          <Settings className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="w-11 h-11 rounded-xl flex items-center justify-center text-white/80 hover:text-rose-200 hover:bg-rose-500/20 transition-colors"
          title="Đăng xuất"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>

    </aside>
  );
}