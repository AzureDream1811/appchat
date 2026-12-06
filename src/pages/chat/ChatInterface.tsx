import { useEffect, useState } from "react";
import { useAppDispatch } from "../../hooks/useAppDispatch";
import { useAppSelector } from "../../hooks/useAppSelector";
import Header from "../common/Header";
import SideBar from "./SideBar";
import ChatWindow from "./ChatWindow";
import EmptyChat from "./EmptyChat";
import CreateGroupModal from "./CreateGroupModal";
import {
  enterRoom,
  leaveRoom,
  loadConversations,
  loadMoreMessages,
  selectConversation,
  sendMessage,
  startDirectChat,
} from "../../store/chatThunks";
import { chatErrorSet } from "../../store/slices/chatSlice";

export default function ChatInterface() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const {
    conversations,
    selectedId,
    messages,
    roomMembers,
    pagination,
    isLoadingMore,
    error: chatError,
  } = useAppSelector((state) => state.chat);
  const selectedConversation = conversations.find(
    (conversation) => conversation.id === selectedId,
  );
  const [activeTab, setActiveTab] = useState("messages");
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isRoomInfoOpen, setIsRoomInfoOpen] = useState(false);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [isJoiningRoom, setIsJoiningRoom] = useState(false);
  const [isLeavingRoom, setIsLeavingRoom] = useState(false);

  useEffect(() => {
    if (user) {
      void dispatch(loadConversations(user))
        .unwrap()
        .catch((error: unknown) =>
          console.error("Không thể tải danh sách conversation:", error),
        );
    }
  }, [dispatch, user]);

  async function handleSelectConversation(conversationId: string) {
    const conversation = conversations.find((item) => item.id === conversationId);
    if (!conversation) return;

    setIsRoomInfoOpen(false);
    try {
      await dispatch(selectConversation(conversation)).unwrap();
    } catch (error) {
      console.error("Không thể tải lịch sử cuộc trò chuyện:", error);
    }
  }

  function handleStartDirectChat(username: string) {
    void dispatch(startDirectChat(username)).unwrap().catch((error: unknown) => {
      console.error("Không thể mở cuộc trò chuyện:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Không thể mở cuộc trò chuyện. Vui lòng thử lại.",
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
    setIsCreatingRoom(true);
    try {
      await dispatch(
        enterRoom({ roomName: groupName, operation: "create" }),
      ).unwrap();
      setIsCreateGroupOpen(false);
    } catch (error: unknown) {
      alert(
        error instanceof Error
          ? error.message
          : "Tạo nhóm thất bại! Tên nhóm có thể đã tồn tại trên hệ thống.",
      );
    } finally {
      setIsCreatingRoom(false);
    }
  }

  async function handleJoinGroup(groupName: string) {
    setIsJoiningRoom(true);
    try {
      await dispatch(
        enterRoom({ roomName: groupName, operation: "join" }),
      ).unwrap();
      setIsCreateGroupOpen(false);
      return true;
    } catch (error: unknown) {
      alert(
        error instanceof Error
          ? error.message
          : "Tham gia phòng thất bại! Phòng có thể không tồn tại.",
      );
      return false;
    } finally {
      setIsJoiningRoom(false);
    }
  }

  async function handleLeaveRoom() {
    if (!selectedConversation) return;
    if (
      !window.confirm(`Bạn có chắc muốn rời phòng "${selectedConversation.name}"?`)
    ) {
      return;
    }
    setIsLeavingRoom(true);
    try {
      await dispatch(leaveRoom(selectedConversation)).unwrap();
      setIsRoomInfoOpen(false);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Không thể rời phòng.");
    } finally {
      setIsLeavingRoom(false);
    }
  }

  async function handleLoadMore() {
    await dispatch(loadMoreMessages()).unwrap();
  }

  const currentMessages = selectedId ? messages[selectedId] ?? [] : [];
  const currentPagination = selectedId ? pagination[selectedId] : undefined;
  const currentRoomMembers = selectedId ? roomMembers[selectedId] ?? [] : [];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white select-none">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />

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
          onToggleInfo={() => {
            if (selectedConversation.type === "group") {
              setIsRoomInfoOpen((previous) => !previous);
            }
          }}
          isInfoOpen={isRoomInfoOpen}
          roomMembers={currentRoomMembers}
          onCloseInfo={() => setIsRoomInfoOpen(false)}
          onLeaveRoom={handleLeaveRoom}
          isLeavingRoom={isLeavingRoom}
          canLeaveRoom={true}
          onLoadMore={handleLoadMore}
          hasMore={currentPagination?.hasMore ?? false}
          isLoadingMore={isLoadingMore}
          error={chatError}
          onDismissError={() => dispatch(chatErrorSet(null))}
        />
      ) : (
        <EmptyChat />
      )}

      <CreateGroupModal
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
        onCreateGroup={handleCreateGroup}
        onJoinGroup={handleJoinGroup}
        loading={isCreatingRoom || isJoiningRoom}
      />
    </div>
  );
}
