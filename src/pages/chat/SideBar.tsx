import { useState, type SyntheticEvent } from "react";
import { Users } from "lucide-react";
import type { Conversation } from "../../types/chat";
import { checkUserExist } from "../../services/userService";
import { formatChatTime } from "../../utils/chatMessage";
import SearchBar from "./SearchBar";

interface ConversationListProps {
  conversations: Conversation[];
  selectedId: string | null;
  onSelectConversation: (id: string) => void;
  onOpenCreateGroup?: () => void;
  onStartDirectChat?: (username: string) => void;
  onJoinRoom?: (roomName: string) => Promise<boolean>;
}

export default function ConversationList({
  conversations,
  selectedId,
  onSelectConversation,
  onOpenCreateGroup,
  onStartDirectChat,
  onJoinRoom,
}: ConversationListProps) {

  const [username, setUsername] = useState("");
  const [roomName, setRoomName] = useState("");
  const [joiningRoom, setJoiningRoom] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "unread">("all");

  const filteredConversations = conversations.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTab = filterTab === "all" || (filterTab === "unread" && (item.unreadCount ?? 0) > 0);
    return matchesSearch && matchesTab;
  });
  
  async function handleCheckUsername() {
    const value = username.trim();

    if (!value) {
      setError("Vui lòng nhập tên người dùng.");
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const user = await checkUserExist(value);
      if (!user) {
        setResult(`Người dùng "${value}" không tồn tại.`);
      } else {
        setResult(`Người dùng "${value}" tồn tại. Bạn có thể bắt đầu trò chuyện.`);
        onStartDirectChat?.(value);
      }
    } catch {
      setError("Có lỗi xảy ra khi kiểm tra tên người dùng.");
    } finally {
      setLoading(false);
    }
  }

  async function handleJoinRoom(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = roomName.trim();

    if (!value) {
      setError("Vui lòng nhập tên phòng.");
      setResult(null);
      return;
    }

    setJoiningRoom(true);
    setError(null);
    setResult(null);

    try {
      const joined = await onJoinRoom?.(value);
      if (!joined) return;
      setResult(`Đã tham gia phòng "${value}".`);
      setRoomName("");
    } catch {
      setError("Không thể tham gia phòng.");
    } finally {
      setJoiningRoom(false);
    }
  }

  return (
    <div className="w-80 md:w-88 h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 transition-colors">

      {/* Header: Search, UserPlus, Users */}
      <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
        <SearchBar
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Tìm kiếm bạn bè, nhóm..."
        />

        <button
          type="button"
          onClick={onOpenCreateGroup}
          className="p-2 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          title="Tạo nhóm chat"
        >
          <Users className="w-4 h-4" />
        </button>
      </div>

      {/* Check username */}
      <div className="p-3 border-b border-slate-100 dark:border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCheckUsername();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Nhập username..."
              className="flex-1 min-w-0 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 px-3 py-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
            />

            <button
              type="submit"
              disabled={loading}
              className="px-3 py-2 bg-blue-600 text-white text-sm rounded-lg disabled:opacity-50"
            >
              {loading ? "Đang tìm..." : "Kiểm tra"}
            </button>
          </form>

          {loading && (
            <p className="text-sm text-slate-500 mt-2">
              Đang kiểm tra username...
            </p>
          )}

          {error && (
            <p className="text-sm text-red-500 mt-2">
              {error}
            </p>
          )}

          {result && (
            <p className="text-sm text-blue-600 mt-2">
              {result}
            </p>
          )}
      </div>

      {/* Find & Join room */}
      <div className="p-3 border-b border-slate-100 dark:border-slate-800">
        <form onSubmit={handleJoinRoom} className="flex gap-2">
          <input
            type="text"
            value={roomName}
            onChange={(event) => setRoomName(event.target.value)}
            placeholder="Nhập tên phòng..."
            className="flex-1 min-w-0 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 px-3 py-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          <button
            type="submit"
            disabled={joiningRoom}
            className="px-3 py-2 bg-blue-600 text-white text-sm rounded-lg disabled:opacity-50"
          >
            {joiningRoom ? "Đang vào..." : "Tham gia"}
          </button>
        </form>
      </div>

      {/* Filter tabs */}
      <div className="flex px-4 pt-2 border-b border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 gap-4">
        <button
          type="button"
          onClick={() => setFilterTab("all")}
          className={`pb-2 transition-all relative ${filterTab === "all"
            ? "text-blue-600 dark:text-blue-400 font-bold"
            : "hover:text-slate-800 dark:hover:text-slate-200"
            }`}
        >
          Tất cả
          {filterTab === "all" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setFilterTab("unread")}
          className={`pb-2 transition-all relative ${filterTab === "unread"
            ? "text-blue-600 dark:text-blue-400 font-bold"
            : "hover:text-slate-800 dark:hover:text-slate-200"
            }`}
        >
          Chưa đọc
          {filterTab === "unread" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full" />
          )}
        </button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800/70">
        {filteredConversations.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Không tìm thấy cuộc trò chuyện nào
          </div>
        ) : (
          filteredConversations.map((item) => {
            const isSelected = item.id === selectedId;

            return (
              <div
                key={item.id}
                onClick={() => onSelectConversation(item.id)}
                className={`flex items-center gap-3 p-3 cursor-pointer transition-colors select-none ${isSelected
                  ? "bg-blue-50/80 dark:bg-slate-800 border-l-4 border-blue-600 dark:border-blue-500"
                  : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  }`}
              >
                <div className="relative shrink-0">
                  <img
                    src={item.avatar}
                    alt={item.name}
                    className="w-12 h-12 rounded-full object-cover bg-slate-200 dark:bg-slate-700 border border-slate-100 dark:border-slate-700 shadow-xs"
                  />
                  {item.isOnline && (
                    <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full"></span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-1">
                    <h4
                      className={`text-base truncate ${isSelected ? "font-bold text-blue-900 dark:text-blue-300" : "font-semibold text-slate-800 dark:text-slate-100"
                        }`}
                    >
                      {item.name}
                    </h4>
                    <span className="text-[12px] text-slate-500 dark:text-slate-400 shrink-0 ml-2">
                      {item.lastMessageTime
                        ? formatChatTime(item.lastMessageTime)
                        : ""}
                    </span>
                  </div>

                  <div className="flex justify-between items-center gap-2">
                    <p className="text-[14px] text-slate-500 dark:text-slate-400 truncate flex-1">
                      {item.lastMessage}
                    </p>
                    {(item.unreadCount ?? 0) > 0 && (
                      <span className="shrink-0 bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-4 text-center">
                        {item.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}