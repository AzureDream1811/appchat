import type { Middleware } from "@reduxjs/toolkit";
import type { Conversation, Message } from "../../types/chat";
import {
  type IncomingChatMessage,
  isReceivedChatMessage,
  subscribeToChatMessages,
} from "../../services/chatService";
import {
  createDirectConversation,
  createMessageId,
  formatChatTime,
  getConversationId,
} from "../../utils/chatMessage";
import {
  chatErrorSet,
  messageAdded,
  messageConfirmed,
} from "../slices/chatSlice";

function mapReceivedMessage(
  received: IncomingChatMessage,
  username: string,
): { conversationId: string; conversation: Conversation; message: Message } {
  const isRoom = received.type === 1;
  const senderName = received.name.trim();
  const recipientName = received.to.trim();
  const isMe =
    senderName.toLocaleLowerCase() === username.trim().toLocaleLowerCase();
  const targetName = isRoom
    ? recipientName
    : isMe
      ? recipientName
      : senderName;
  const type = isRoom ? "group" : "direct";
  const conversationId = getConversationId(type, targetName);
  const conversation =
    type === "direct"
      ? createDirectConversation(targetName)
      : {
          id: conversationId,
          name: targetName,
          avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(targetName)}`,
          type: "group" as const,
          unreadCount: 0,
        };

  return {
    conversationId,
    conversation,
    message: {
      id: createMessageId(received.id),
      conversationId,
      senderName,
      content: received.mes,
      createdAt: formatChatTime(received.createAt),
      isMe,
    },
  };
}

export const webSocketMiddleware: Middleware = (store) => {
  subscribeToChatMessages((response) => {
    if (response.status === "error") {
      store.dispatch(chatErrorSet(response.mes));
      return;
    }
    if (!isReceivedChatMessage(response.data)) {
      console.warn("Ignoring malformed SEND_CHAT response.", response.data);
      return;
    }

    const username = store.getState().auth.user ?? "";
    const mapped = mapReceivedMessage(response.data, username);

    if (mapped.message.isMe) {
      const optimisticMessage = store
        .getState()
        .chat.messages[mapped.conversationId]
        ?.find(
          (message) =>
            message.isMe &&
            message.deliveryStatus !== undefined &&
            message.content === mapped.message.content,
        );
      if (optimisticMessage) {
        store.dispatch(
          messageConfirmed({
            conversationId: mapped.conversationId,
            optimisticMessageId: optimisticMessage.id,
            message: mapped.message,
          }),
        );
        return;
      }
    }

    store.dispatch(
      messageAdded({
        conversationId: mapped.conversationId,
        conversation: mapped.conversation,
        message: mapped.message,
      }),
    );
  });

  return (next) => (action) => next(action);
};

