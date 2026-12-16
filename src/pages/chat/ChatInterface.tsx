import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckSquare } from "lucide-react";
import { toast } from "sonner";
import Header from "../common/Header";
import SideBar from "./SideBar";
import ChatWindow from "./ChatWindow";
import EmptyChat from "./EmptyChat";
import CreateGroupModal from "./CreateGroupModal";
import ContactsView from "./ContactsView";
import UserProfileModal from "./UserProfileModal";
import { useAppDispatch } from "../../hooks/useAppDispatch";
import { useAppSelector } from "../../hooks/useAppSelector";
import { clearSession, updateProfile } from "../../store/slices/authSlice";
import { conversationUpserted } from "../../store/slices/chatSlice";
import { socket } from "../../services/socket";
import { getDefaultProfile } from "../../utils/profileStorage";
import {
  enterRoom,
  leaveRoom,
  loadConversations,
  loadMoreMessages,
  selectConversation,
  sendMessage,
} from "../../store/chatThunks";
import { createDirectConversation } from "../../utils/chatMessage";

function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "string") return error;
  return error instanceof Error ? error.message : fallback;
}

export default function ChatInterface() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const profile = useAppSelector((state) => state.auth.profile);
  const {
    conversations,
    selectedId,
    messages,
    roomMembers,
    roomOwners,
    pagination,
    loadingMore,
    isCreatingRoom,
    isJoiningRoom,
    isLeavingRoom,
  } = useAppSelector((state) => state.chat);
  const selectedConversation = conversations.find(
    (conversation) => conversation.id === selectedId,
  );
  const [activeTab, setActiveTab] = useState("messages");
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isRoomInfoOpen, setIsRoomInfoOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    void dispatch(loadConversations(user))
      .unwrap()
      .catch((error: unknown) => {
        console.error("Không thể tải danh sách conversation:", error);
        toast.error(getErrorMessage(error, "Không thể tải danh sách trò chuyện."));
      });
  }, [dispatch, user]);

  async function handleSelectConversation(conversationId: string) {
    const conversation = conversations.find((item) => item.id === conversationId);
    if (!conversation) return;

    setIsRoomInfoOpen(false);
    try {
      await dispatch(selectConversation(conversation)).unwrap();
    } catch (error) {
      console.error("Không thể tải lịch sử cuộc trò chuyện:", error);
      toast.error(getErrorMessage(error, "Không thể tải lịch sử trò chuyện."));
    }
  }

  function handleStartDirectChat(username: string) {
    const trimmed = username.trim();
    if (trimmed.toLocaleLowerCase() === user?.toLocaleLowerCase()) {
      toast.error("Bạn không thể tự nhắn tin cho chính mình.");
      return;
    }

    const existing = conversations.find(
      (item) =>
        item.type === "direct" &&
        item.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase(),
    );
    const conversation = existing ?? createDirectConversation(trimmed);
    if (!existing) dispatch(conversationUpserted(conversation));
    void dispatch(selectConversation(conversation))
      .unwrap()
      .catch((error: unknown) => {
        console.error("Không thể mở cuộc trò chuyện:", error);
        toast.error(
          getErrorMessage(error, "Không thể mở cuộc trò chuyện. Vui lòng thử lại."),
        );
      });
  }

  async function handleSendMessage(content: string) {
    if (!selectedConversation) return;
    await dispatch(
      sendMessage({ conversation: selectedConversation, content }),
    ).unwrap();
  }

  async function handleCreateGroup(groupName: string) {
    try {
      await dispatch(
        enterRoom({ roomName: groupName, operation: "create" }),
      ).unwrap();
      toast.success(`Đã tạo nhóm "${groupName}".`);
      setIsCreateGroupOpen(false);
    } catch (error: unknown) {
      toast.error(
        getErrorMessage(
          error,
          "Tạo nhóm thất bại! Tên nhóm có thể đã tồn tại trên hệ thống.",
        ),
      );
    }
  }

  async function handleJoinGroup(groupName: string) {
    try {
      await dispatch(
        enterRoom({ roomName: groupName, operation: "join" }),
      ).unwrap();
      toast.success(`Đã tham gia nhóm "${groupName}".`);
      setIsCreateGroupOpen(false);
      return true;
    } catch (error: unknown) {
      toast.error(
        getErrorMessage(
          error,
          "Tham gia phòng thất bại! Phòng có thể không tồn tại.",
        ),
      );
      return false;
    }
  }

  async function handleLeaveRoom() {
    if (!selectedConversation) return;
    try {
      if (
        !window.confirm(
          `Bạn có chắc muốn rời phòng "${selectedConversation.name}"?`,
        )
      ) {
        return;
      }
      await dispatch(leaveRoom(selectedConversation)).unwrap();
      toast.success(`Đã rời nhóm "${selectedConversation.name}".`);
      setIsRoomInfoOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể rời phòng."));
    }
  }

  function handleLogout() {
    if (!window.confirm("Bạn có chắc chắn muốn đăng xuất không?")) return;
    setIsProfileOpen(false);
    void socket
      .request<string>("LOGOUT")
      .then(() => {
        dispatch(clearSession());
        toast.success("Đã đăng xuất.");
        navigate("/login");
      })
      .catch((error: unknown) => {
        console.error(error);
        toast.error("Không thể đồng bộ đăng xuất với máy chủ.");
        dispatch(clearSession());
        navigate("/login");
      });
  }

  function handleOpenFromContacts(conversationId: string) {
    setActiveTab("messages");
    void handleSelectConversation(conversationId);
  }

  function handleStartDirectFromContacts(username: string) {
    setActiveTab("messages");
    handleStartDirectChat(username);
  }

  const currentMessages = selectedId ? messages[selectedId] ?? [] : [];
  const currentPagination = selectedId ? pagination[selectedId] : undefined;
  const currentRoomMembers = selectedId ? roomMembers[selectedId] ?? [] : [];
  const currentRoomOwner = selectedId ? roomOwners[selectedId] : undefined;
  const isLoadingMore = selectedId ? loadingMore[selectedId] ?? false : false;
  const directCount = conversations.filter((c) => c.type === "direct").length;
  const groupCount = conversations.filter((c) => c.type === "group").length;
  const canLeaveRoom =
    !currentRoomOwner ||
    !user ||
    currentRoomOwner.toLowerCase() !== user.toLowerCase();

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white dark:bg-slate-950 select-none">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenProfile={() => setIsProfileOpen(true)}
        onLogout={handleLogout}
      />

      {activeTab === "contacts" ? (
        <ContactsView
          conversations={conversations}
          onOpenConversation={handleOpenFromContacts}
          onStartDirectChat={handleStartDirectFromContacts}
          onOpenCreateGroup={() => setIsCreateGroupOpen(true)}
        />
      ) : activeTab === "todos" ? (
        <div className="flex flex-1 flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-6 text-center transition-colors">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100/70 dark:bg-blue-500/15 text-[#0068ff] dark:text-blue-400">
            <CheckSquare className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            Quản lý Công việc
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Tính năng giao việc và nhắc hẹn trong nhóm đang được phát triển.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab("messages")}
            className="mt-5 rounded-xl bg-[#0068ff] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            Quay lại Tin nhắn
          </button>
        </div>
      ) : (
        <>
          <SideBar
            conversations={conversations}
            selectedId={selectedId}
            onSelectConversation={handleSelectConversation}
            onOpenCreateGroup={() => setIsCreateGroupOpen(true)}
            onStartDirectChat={handleStartDirectChat}
            onJoinRoom={handleJoinGroup}
          />

          {selectedConversation ? (
            <ChatWindow
              key={selectedConversation.id}
              conversation={selectedConversation}
              messages={currentMessages}
              onSendMessage={handleSendMessage}
              onToggleInfo={() => setIsRoomInfoOpen((previous) => !previous)}
              isInfoOpen={isRoomInfoOpen}
              roomMembers={currentRoomMembers}
              roomOwner={currentRoomOwner}
              currentUsername={user ?? undefined}
              onCloseInfo={() => setIsRoomInfoOpen(false)}
              onLeaveRoom={handleLeaveRoom}
              isLeavingRoom={isLeavingRoom}
              canLeaveRoom={canLeaveRoom}
              onLoadMore={() =>
                selectedId
                  ? dispatch(loadMoreMessages(selectedId)).unwrap()
                  : Promise.resolve()
              }
              hasMore={currentPagination?.hasMore ?? false}
              isLoadingMore={isLoadingMore}
            />
          ) : (
            <EmptyChat />
          )}
        </>
      )}

      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        username={user ?? "Người dùng"}
        profile={profile ?? getDefaultProfile(user ?? "Người dùng")}
        directCount={directCount}
        groupCount={groupCount}
        onSaveProfile={(nextProfile) => dispatch(updateProfile(nextProfile))}
        onLogout={handleLogout}
      />

      {isCreateGroupOpen && (
        <CreateGroupModal
          onClose={() => setIsCreateGroupOpen(false)}
          onCreateGroup={handleCreateGroup}
          onJoinGroup={handleJoinGroup}
          loading={isCreatingRoom || isJoiningRoom}
        />
      )}
    </div>
  );
}
