import { createAsyncThunk } from "@reduxjs/toolkit";
import type {
  Conversation,
  Message,
  PeopleChatMessage,
  RoomChatMessage,
  RoomMember,
} from "../types/chat";
import type { RootState } from "./reduxStore";
import {
  createRoom,
  getRoomChatMessages,
  joinRoom,
  outRoom,
} from "../services/roomService";
import {
  getDirectChatMessages,
  sendChatMessage,
} from "../services/chatService";
import { getUserList } from "../services/userService";
import {
  conversationSelected,
  conversationUpserted,
  historyLoaded,
  messageAdded,
  messageRemoved,
} from "./slices/chatSlice";
import {
  createMessageId,
  decodeEmojis,
  getConversationId,
  normalizeChatTimestamp,
} from "../utils/chatMessage";

type HistoryMessage = PeopleChatMessage | RoomChatMessage;
type ThunkConfig = { state: RootState; rejectValue: string };

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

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
      content: decodeEmojis(message.mes),
      createdAt: normalizeChatTimestamp(message.createAt),
      isMe: message.name.toLocaleLowerCase() === username.toLocaleLowerCase(),
    }));
}

export const loadConversations = createAsyncThunk<
  Conversation[],
  string,
  ThunkConfig
>("chat/loadConversations", async (user, { getState, rejectWithValue }) => {
  try {
    const userList = await getUserList();
    if (getState().auth.user !== user) return [];

    const currentUser = user.trim().toLocaleLowerCase();
    const seen = new Set<string>();

    return userList.flatMap((item) => {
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
          lastMessageTime: item.actionTime
            ? normalizeChatTimestamp(item.actionTime)
            : "",
          unreadCount: 0,
          isOnline: false,
        },
      ];
    });
  } catch (error) {
    return rejectWithValue(
      getErrorMessage(error, "Không thể tải danh sách cuộc trò chuyện."),
    );
  }
});

export const selectConversation = createAsyncThunk<
  void,
  Conversation,
  ThunkConfig
>(
  "chat/selectConversation",
  async (conversation, { dispatch, getState, rejectWithValue }) => {
    dispatch(conversationSelected(conversation.id));

    if (getState().chat.pagination[conversation.id]) return;

    const requestUser = getState().auth.user;
    const username = requestUser ?? "Tôi";
    try {
      if (conversation.type === "group") {
        const response = await getRoomChatMessages(conversation.name, 1);
        if (getState().auth.user !== requestUser) return;
        const history = response.chatMess ?? response.chatData ?? [];
        dispatch(
          historyLoaded({
            conversationId: conversation.id,
            messages: mapHistory(history, conversation.id, username),
            page: 1,
            hasMore: history.length >= 50,
            roomMembers: response.user ?? response.userList ?? [],
            roomOwner: response.own,
          }),
        );
        return;
      }

      const history = await getDirectChatMessages(conversation.name, 1);
      if (getState().auth.user !== requestUser) return;
      dispatch(
        historyLoaded({
          conversationId: conversation.id,
          messages: mapHistory(history, conversation.id, username),
          page: 1,
          hasMore: history.length >= 50,
        }),
      );
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Không thể tải lịch sử cuộc trò chuyện."),
      );
    }
  },
);

export const loadMoreMessages = createAsyncThunk<
  void,
  string,
  ThunkConfig
>(
  "chat/loadMoreMessages",
  async (conversationId, { dispatch, getState, rejectWithValue }) => {
    const state = getState();
    const conversation = state.chat.conversations.find(
      (item) => item.id === conversationId,
    );
    const pagination = state.chat.pagination[conversationId];
    if (!conversation || !pagination?.hasMore) return;

    const page = pagination.page + 1;
    const requestUser = state.auth.user;
    const username = requestUser ?? "Tôi";

    try {
      if (conversation.type === "group") {
        const response = await getRoomChatMessages(conversation.name, page);
        if (getState().auth.user !== requestUser) return;
        const history = response.chatMess ?? response.chatData ?? [];
        dispatch(
          historyLoaded({
            conversationId,
            messages: mapHistory(history, conversationId, username),
            page,
            hasMore: history.length >= 50,
            roomMembers: response.user ?? response.userList ?? [],
            roomOwner: response.own,
          }),
        );
        return;
      }

      const history = await getDirectChatMessages(conversation.name, page);
      if (getState().auth.user !== requestUser) return;
      dispatch(
        historyLoaded({
          conversationId,
          messages: mapHistory(history, conversationId, username),
          page,
          hasMore: history.length >= 50,
        }),
      );
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Không thể tải thêm tin nhắn cũ."),
      );
    }
  },
  {
    condition: (conversationId, { getState }) => {
      const state = getState();
      return (
        Boolean(state.chat.pagination[conversationId]?.hasMore) &&
        !state.chat.loadingMore[conversationId]
      );
    },
  },
);

export const sendMessage = createAsyncThunk<
  void,
  { conversation: Conversation; content: string },
  ThunkConfig
>(
  "chat/sendMessage",
  async ({ conversation, content }, { dispatch, getState, rejectWithValue }) => {
    const username = getState().auth.user;
    if (!username) return rejectWithValue("Bạn cần đăng nhập để gửi tin nhắn.");

    const message: Message = {
      id: createMessageId(),
      conversationId: conversation.id,
      senderName: username,
      content,
      createdAt: normalizeChatTimestamp(),
      isMe: true,
    };
    dispatch(messageAdded({ conversationId: conversation.id, message }));

    try {
      await sendChatMessage(
        conversation.type === "group" ? "room" : "people",
        conversation.name,
        content,
      );
    } catch (error) {
      dispatch(
        messageRemoved({
          conversationId: conversation.id,
          messageId: message.id,
        }),
      );
      return rejectWithValue(
        getErrorMessage(error, "Không thể gửi tin nhắn."),
      );
    }
  },
);

export const enterRoom = createAsyncThunk<
  void,
  { roomName: string; operation: "create" | "join" },
  ThunkConfig
>(
  "chat/enterRoom",
  async ({ roomName, operation }, { dispatch, getState, rejectWithValue }) => {
    const isCreating = operation === "create";
    const username = getState().auth.user ?? "Tôi";

    try {
      const room = isCreating
        ? await createRoom(roomName)
        : await joinRoom(roomName);
      if (getState().auth.user !== username) return;
      const conversationId = getConversationId("group", room.name);
      const history = room.chatData ?? room.chatMess ?? [];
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
          (isCreating
            ? "Nhóm chat vừa được tạo. Hãy gửi lời chào!"
            : "Bạn đã tham gia nhóm chat."),
        lastMessageTime: latestMessage?.createdAt ?? normalizeChatTimestamp(),
        unreadCount: 0,
      };

      dispatch(conversationUpserted(conversation));
      dispatch(
        historyLoaded({
          conversationId,
          messages,
          page: 1,
          hasMore: history.length >= 50,
          roomMembers: members,
          roomOwner: room.own ?? (isCreating ? username : undefined),
        }),
      );
      dispatch(conversationSelected(conversationId));
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(
          error,
          isCreating ? "Tạo nhóm thất bại." : "Tham gia phòng thất bại.",
        ),
      );
    }
  },
);

export const leaveRoom = createAsyncThunk<
  string | null,
  Conversation,
  ThunkConfig
>(
  "chat/leaveRoom",
  async (conversation, { getState, rejectWithValue }) => {
    if (conversation.type !== "group") {
      return rejectWithValue("Chỉ có thể rời phòng nhóm.");
    }

    const requestUser = getState().auth.user;
    try {
      await outRoom(conversation.name);
      if (getState().auth.user !== requestUser) return null;
      return conversation.id;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Không thể rời phòng."));
    }
  },
);
