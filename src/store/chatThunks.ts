import { createAsyncThunk } from "@reduxjs/toolkit";
import type { AppDispatch, RootState } from "./reduxStore";
import type {
  Conversation,
  Message,
  PeopleChatMessage,
  RoomChatMessage,
  RoomMember,
} from "../types/chat";
import {
  getDirectChatMessages,
  sendChatMessage as sendChatMessageService,
} from "../services/chatService";
import {
  createRoom,
  getRoomChatMessages,
  joinRoom,
  outRoom,
} from "../services/roomService";
import { getUserList } from "../services/userService";
import {
  createDirectConversation,
  createMessageId,
  formatChatTime,
  getConversationId,
} from "../utils/chatMessage";
import {
  chatErrorSet,
  conversationRemoved,
  conversationSelected,
  conversationUpserted,
  conversationsLoaded,
  historyLoaded,
  loadMoreFinished,
  loadMoreStarted,
  messageAdded,
  messageDeliveryUpdated,
  messageRemoved,
} from "./slices/chatSlice";

type ThunkConfig = {
  state: RootState;
  dispatch: AppDispatch;
};

type HistoryMessage = PeopleChatMessage | RoomChatMessage;

function mapHistory(
  history: HistoryMessage[],
  conversationId: string,
  username: string,
): Message[] {
  return [...history]
    .sort((a, b) => a.id - b.id)
    .map((message) => ({
      id: createMessageId(message.id),
      conversationId,
      senderName: message.name,
      content: message.mes,
      createdAt: formatChatTime(message.createAt),
      isMe: message.name.toLocaleLowerCase() === username.toLocaleLowerCase(),
    }));
}

export const loadConversations = createAsyncThunk<void, string, ThunkConfig>(
  "chat/loadConversations",
  async (username, { dispatch }) => {
    const userList = await getUserList();
    const currentUser = username.trim().toLocaleLowerCase();
    const seen = new Set<string>();
    const conversations = userList.flatMap((item) => {
      const name = item.name.trim();
      const normalizedName = name.toLocaleLowerCase();
      const key = `${item.type}:${normalizedName}`;
      if (!name || normalizedName === currentUser || seen.has(key)) return [];
      seen.add(key);

      const isRoom = item.type === 1;
      return [
        {
          id: getConversationId(isRoom ? "group" : "direct", name),
          name,
          avatar: `https://api.dicebear.com/7.x/${
            isRoom ? "bottts" : "avataaars"
          }/svg?seed=${encodeURIComponent(name)}`,
          type: isRoom ? ("group" as const) : ("direct" as const),
          lastMessage: "",
          lastMessageTime: item.actionTime ? formatChatTime(item.actionTime) : "",
          unreadCount: 0,
          isOnline: false,
        },
      ];
    });

    dispatch(conversationsLoaded(conversations));
  },
);

export const selectConversation = createAsyncThunk<
  void,
  Conversation,
  ThunkConfig
>("chat/selectConversation", async (conversation, { dispatch, getState }) => {
  dispatch(conversationSelected(conversation.id));
  if (getState().chat.pagination[conversation.id]) return;

  const username = getState().auth.user ?? "";
  if (conversation.type === "group") {
    const response = await getRoomChatMessages(conversation.name, 1);
    const history = response.chatMess ?? response.chatData ?? [];
    dispatch(
      historyLoaded({
        conversationId: conversation.id,
        messages: mapHistory(history, conversation.id, username),
        page: 1,
        hasMore: history.length > 0,
        roomMembers: response.user ?? response.userList ?? [],
      }),
    );
    return;
  }

  const history = await getDirectChatMessages(conversation.name, 1);
  dispatch(
    historyLoaded({
      conversationId: conversation.id,
      messages: mapHistory(history, conversation.id, username),
      page: 1,
      hasMore: history.length > 0,
    }),
  );
});

export const startDirectChat = createAsyncThunk<void, string, ThunkConfig>(
  "chat/startDirectChat",
  async (name, { dispatch, getState }) => {
    const trimmed = name.trim();
    const username = getState().auth.user ?? "";
    if (trimmed.toLocaleLowerCase() === username.toLocaleLowerCase()) {
      throw new Error("Bạn không thể tự nhắn tin cho chính mình.");
    }

    const existing = getState().chat.conversations.find(
      (conversation) =>
        conversation.type === "direct" &&
        conversation.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase(),
    );
    const conversation = existing ?? createDirectConversation(trimmed);
    if (!existing) dispatch(conversationUpserted(conversation));
    await dispatch(selectConversation(conversation)).unwrap();
  },
);

export const loadMoreMessages = createAsyncThunk<void, void, ThunkConfig>(
  "chat/loadMoreMessages",
  async (_, { dispatch, getState }) => {
    const state = getState();
    const conversationId = state.chat.selectedId;
    const conversation = state.chat.conversations.find(
      (item) => item.id === conversationId,
    );
    if (!conversationId || !conversation || state.chat.isLoadingMore) return;

    const pagination = state.chat.pagination[conversationId];
    if (!pagination?.hasMore) return;

    const nextPage = pagination.page + 1;
    dispatch(loadMoreStarted());
    try {
      const username = state.auth.user ?? "";
      if (conversation.type === "group") {
        const response = await getRoomChatMessages(conversation.name, nextPage);
        const history = response.chatMess ?? response.chatData ?? [];
        dispatch(
          historyLoaded({
            conversationId,
            messages: mapHistory(history, conversationId, username),
            page: nextPage,
            hasMore: history.length > 0,
            roomMembers: response.user ?? response.userList ?? [],
          }),
        );
      } else {
        const history = await getDirectChatMessages(
          conversation.name,
          nextPage,
        );
        dispatch(
          historyLoaded({
            conversationId,
            messages: mapHistory(history, conversationId, username),
            page: nextPage,
            hasMore: history.length > 0,
          }),
        );
      }
    } finally {
      dispatch(loadMoreFinished());
    }
  },
);

export const sendMessage = createAsyncThunk<
  void,
  { conversation: Conversation; content: string },
  ThunkConfig
>(
  "chat/sendMessage",
  async ({ conversation, content }, { dispatch, getState }) => {
    const username = getState().auth.user;
    if (!username) throw new Error("Không xác định được người gửi tin nhắn.");

    const optimisticMessage: Message = {
      id: createMessageId(),
      conversationId: conversation.id,
      senderName: username,
      content: content.trim(),
      createdAt: formatChatTime(),
      isMe: true,
      deliveryStatus: "pending",
    };

    dispatch(chatErrorSet(null));
    dispatch(
      messageAdded({
        conversationId: conversation.id,
        message: optimisticMessage,
      }),
    );

    try {
      await sendChatMessageService(
        conversation.type === "group" ? "room" : "people",
        conversation.name,
        content,
      );
      dispatch(
        messageDeliveryUpdated({
          conversationId: conversation.id,
          messageId: optimisticMessage.id,
          deliveryStatus: "sent",
        }),
      );
    } catch (error) {
      dispatch(
        messageRemoved({
          conversationId: conversation.id,
          messageId: optimisticMessage.id,
        }),
      );
      throw error;
    }
  },
);

export const enterRoom = createAsyncThunk<
  void,
  { roomName: string; operation: "create" | "join" },
  ThunkConfig
>("chat/enterRoom", async ({ roomName, operation }, { dispatch, getState }) => {
  const room =
    operation === "create"
      ? await createRoom(roomName)
      : await joinRoom(roomName);
  const conversationId = getConversationId("group", room.name);
  const history = room.chatData ?? room.chatMess ?? [];
  const username = getState().auth.user ?? "";
  const messages = mapHistory(history, conversationId, username);
  const members: RoomMember[] = room.user ?? room.userList ?? [];
  const latestMessage = messages.at(-1);
  const conversation: Conversation = {
    id: conversationId,
    name: room.name,
    avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(room.name)}`,
    type: "group",
    lastMessage:
      latestMessage?.content ??
      (operation === "create"
        ? "Nhóm chat vừa được tạo. Hãy gửi lời chào!"
        : "Bạn đã tham gia nhóm chat."),
    lastMessageTime: latestMessage?.createdAt ?? formatChatTime(),
    unreadCount: 0,
  };

  dispatch(conversationUpserted(conversation));
  dispatch(
    historyLoaded({
      conversationId,
      messages,
      page: 1,
      hasMore: history.length > 0,
      roomMembers: members,
    }),
  );
  dispatch(conversationSelected(conversationId));
});

export const leaveRoom = createAsyncThunk<void, Conversation, ThunkConfig>(
  "chat/leaveRoom",
  async (conversation, { dispatch }) => {
    if (conversation.type !== "group") return;
    await outRoom(conversation.name);
    dispatch(conversationRemoved(conversation.id));
  },
);
