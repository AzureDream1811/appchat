import { useMemo, useState, type SyntheticEvent } from "react";
import {
  ArrowDownAZ,
  ArrowUpZA,
  MessageSquare,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import type { Conversation } from "../../types/chat";
import { checkUserExist } from "../../services/userService";
import { formatChatTime } from "../../utils/chatMessage";
import SearchBar from "./SearchBar";

interface ContactsViewProps {
  conversations: Conversation[];
  onOpenConversation: (conversationId: string) => void;
  onStartDirectChat: (username: string) => void;
  onOpenCreateGroup: () => void;
}

type ContactTab = "friends" | "groups";

export default function ContactsView({
  conversations,
  onOpenConversation,
  onStartDirectChat,
  onOpenCreateGroup,
}: ContactsViewProps) {
  const [contactTab, setContactTab] = useState<ContactTab>("friends");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortAsc, setSortAsc] = useState(true);

  const [lookupUsername, setLookupUsername] = useState("");
  const [checkingUser, setCheckingUser] = useState(false);
  const [lookupFeedback, setLookupFeedback] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  const directContacts = useMemo(
    () => conversations.filter((item) => item.type === "direct"),
    [conversations],
  );

  const groupContacts = useMemo(
    () => conversations.filter((item) => item.type === "group"),
    [conversations],
  );

  const filteredItems = useMemo(() => {
    const source = contactTab === "friends" ? directContacts : groupContacts;
    const keyword = searchTerm.trim().toLocaleLowerCase();

    return source
      .filter((item) => item.name.toLocaleLowerCase().includes(keyword))
      .sort((a, b) => {
        const cmp = a.name.localeCompare(b.name, "vi", { sensitivity: "base" });
        return sortAsc ? cmp : -cmp;
      });
  }, [contactTab, directContacts, groupContacts, searchTerm, sortAsc]);

  const groupedFriends = useMemo(() => {
    if (contactTab !== "friends") return [];

    const groups = new Map<string, Conversation[]>();
    for (const contact of filteredItems) {
      const firstChar = contact.name.trim().charAt(0).toUpperCase() || "#";
      const letter = /[A-ZÀ-Ỹ0-9]/i.test(firstChar) ? firstChar : "#";
      const existing = groups.get(letter);
      if (existing) {
        existing.push(contact);
      } else {
        groups.set(letter, [contact]);
      }
    }
    return Array.from(groups.entries());
  }, [contactTab, filteredItems]);

  async function handleFindFriend(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = lookupUsername.trim();
    if (!trimmed) {
      setLookupFeedback({
        text: "Vui lòng nhập tên người dùng.",
        isError: true,
      });
      return;
    }

    setCheckingUser(true);
    setLookupFeedback(null);
    try {
      const exists = await checkUserExist(trimmed);
      if (!exists) {
        setLookupFeedback({
          text: `Không tìm thấy người dùng "${trimmed}".`,
          isError: true,
        });
        return;
      }

      setLookupUsername("");
      onStartDirectChat(trimmed);
    } catch {
      setLookupFeedback({
        text: "Không thể kiểm tra người dùng. Vui lòng thử lại.",
        isError: true,
      });
    } finally {
      setCheckingUser(false);
    }
  }

  return (
    <div className="flex flex-1 h-full overflow-hidden">
      <aside className="w-80 md:w-88 h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 transition-colors">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Danh bạ</h2>
          <button
            type="button"
            onClick={onOpenCreateGroup}
            className="p-2 text-slate-600 dark:text-slate-300 hover:text-[#0068ff] dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="Tạo hoặc tham gia nhóm"
          >
            <Users className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-slate-100 dark:border-slate-800">
          <form onSubmit={(e) => void handleFindFriend(e)} className="flex gap-2">
            <div className="relative flex-1 min-w-0">
              <UserPlus className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupUsername}
                onChange={(e) => setLookupUsername(e.target.value)}
                placeholder="Tìm bạn theo username..."
                className="w-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 text-sm pl-9 pr-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white dark:focus:bg-slate-700 transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={checkingUser}
              className="shrink-0 px-3 py-2 bg-[#0068ff] hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {checkingUser ? "..." : "Nhắn"}
            </button>
          </form>
          {lookupFeedback && (
            <p
              className={`mt-2 text-xs ${
                lookupFeedback.isError ? "text-rose-600" : "text-emerald-600"
              }`}
            >
              {lookupFeedback.text}
            </p>
          )}
        </div>

        <nav className="p-2 space-y-1">
          <button
            type="button"
            onClick={() => setContactTab("friends")}
            className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm font-semibold transition-colors ${
              contactTab === "friends"
                ? "bg-blue-50 text-[#0068ff]"
                : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            <span className="flex items-center gap-3">
              <UserCheck className="w-5 h-5" />
              Danh sách bạn bè
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs ${
                contactTab === "friends"
                  ? "bg-[#0068ff] text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {directContacts.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setContactTab("groups")}
            className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm font-semibold transition-colors ${
              contactTab === "groups"
                ? "bg-blue-50 text-[#0068ff]"
                : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            <span className="flex items-center gap-3">
              <Users className="w-5 h-5" />
              Danh sách nhóm
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs ${
                contactTab === "groups"
                  ? "bg-[#0068ff] text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {groupContacts.length}
            </span>
          </button>
        </nav>
      </aside>

      <section className="flex-1 min-w-0 h-full bg-[#eef0f3] dark:bg-slate-950 flex flex-col overflow-hidden transition-colors">
        <div className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            {contactTab === "friends" ? (
              <UserCheck className="w-5 h-5 text-[#0068ff]" />
            ) : (
              <Users className="w-5 h-5 text-[#0068ff]" />
            )}
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">
              {contactTab === "friends"
                ? `Danh sách bạn bè (${filteredItems.length})`
                : `Danh sách nhóm (${filteredItems.length})`}
            </h3>
          </div>

          {contactTab === "groups" && (
            <button
              type="button"
              onClick={onOpenCreateGroup}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0068ff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              <Users className="w-4 h-4" />
              Tạo / Tham gia nhóm
            </button>
          )}
        </div>

        <div className="px-6 pt-4 pb-2 flex items-center gap-3">
          <div className="flex-1 max-w-md bg-white rounded-lg shadow-2xs">
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder={
                contactTab === "friends"
                  ? "Tìm kiếm bạn bè..."
                  : "Tìm kiếm nhóm..."
              }
            />
          </div>

          <button
            type="button"
            onClick={() => setSortAsc((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            title="Đổi thứ tự sắp xếp"
          >
            {sortAsc ? (
              <>
                <ArrowDownAZ className="w-4 h-4 text-[#0068ff]" />
                Tên (A-Z)
              </>
            ) : (
              <>
                <ArrowUpZA className="w-4 h-4 text-[#0068ff]" />
                Tên (Z-A)
              </>
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {filteredItems.length === 0 ? (
            <div className="mt-12 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-white text-slate-400 flex items-center justify-center shadow-xs mb-3">
                {contactTab === "friends" ? (
                  <UserCheck className="w-8 h-8" />
                ) : (
                  <Users className="w-8 h-8" />
                )}
              </div>
              <p className="font-semibold text-slate-700">
                {contactTab === "friends"
                  ? "Chưa có bạn bè nào trong danh sách"
                  : "Bạn chưa tham gia nhóm chat nào"}
              </p>
              <p className="mt-1 text-sm text-slate-500 max-w-sm">
                {contactTab === "friends"
                  ? "Hãy nhập username ở cột bên trái để bắt đầu trò chuyện cùng bạn bè."
                  : "Nhấn nút Tạo / Tham gia nhóm ở góc trên để tạo phòng chat mới."}
              </p>
            </div>
          ) : contactTab === "friends" ? (
            <div className="space-y-5">
              {groupedFriends.map(([letter, contacts]) => (
                <div key={letter}>
                  <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                    {letter}
                  </p>
                  <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100 shadow-2xs">
                    {contacts.map((contact) => (
                      <ContactRow
                        key={contact.id}
                        item={contact}
                        actionLabel="Nhắn tin"
                        onOpen={() => onOpenConversation(contact.id)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100 shadow-2xs">
              {filteredItems.map((group) => (
                <ContactRow
                  key={group.id}
                  item={group}
                  actionLabel="Mở nhóm"
                  onOpen={() => onOpenConversation(group.id)}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function ContactRow({
  item,
  actionLabel,
  onOpen,
}: {
  item: Conversation;
  actionLabel: string;
  onOpen: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 transition-colors">
      <div className="flex items-center gap-3.5 min-w-0">
        <img
          src={item.avatar}
          alt={item.name}
          className="h-11 w-11 rounded-full border border-slate-200 bg-slate-100 object-cover shrink-0"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-800">{item.name}</p>
          <p className="truncate text-xs text-slate-500">
            {item.lastMessage
              ? item.lastMessage
              : item.lastMessageTime
                ? `Hoạt động: ${formatChatTime(item.lastMessageTime)}`
                : item.type === "group"
                  ? "Nhóm trò chuyện"
                  : "Liên hệ cá nhân"}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-50 px-3.5 py-2 text-xs font-semibold text-[#0068ff] hover:bg-[#0068ff] hover:text-white transition-colors"
      >
        <MessageSquare className="h-3.5 w-3.5" />
        {actionLabel}
      </button>
    </div>
  );
}
