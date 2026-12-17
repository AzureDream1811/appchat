import type { Middleware } from "@reduxjs/toolkit";
import { toast } from "sonner";
import type { ReceivedChatMessage } from "../../types/chat";
import { socket } from "../../services/socket";
import { clearSession } from "../slices/authSlice";
import { messageAdded } from "../slices/chatSlice";
import {
  createDirectConversation,
  createGroupConversation,
  createMessageId,
  decodeEmojis,
  getConversationId,
  normalizeChatTimestamp,
} from "../../utils/chatMessage";

function isReceivedChatMessage(value: unknown): value is ReceivedChatMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Partial<ReceivedChatMessage>;
  const type = Number(message.type);
  return (
    typeof message.name === "string" &&
    typeof message.to === "string" &&
    typeof message.mes === "string" &&
    (type === 0 || type === 1)
  );
}

export const webSocketMiddleware: Middleware = (store) => {
  socket.subscribe((response) => {
    if (response.event === "AUTH" && response.status === "error") {
      store.dispatch(clearSession());
      return;
    }

    if (response.event !== "SEND_CHAT") return;
    if (response.status === "error") {
      console.error("SEND_CHAT error:", response.mes);
      toast.error(response.mes || "Không thể gửi tin nhắn.");
      return;
    }
    if (!isReceivedChatMessage(response.data)) {
      console.warn("Ignoring malformed SEND_CHAT response.", response.data);
      return;
    }

    const username = store.getState().auth.user;
    if (!username) return;

    const data = response.data;
    const isRoom = Number(data.type) === 1;
    const isMe =
      data.name.toLocaleLowerCase() === username.toLocaleLowerCase();
    if (isMe) return;

    const conversationName = isRoom ? data.to : data.name;
    const conversationType = isRoom ? "group" : "direct";
    const conversationId = getConversationId(
      conversationType,
      conversationName,
    );
    const conversation = isRoom
      ? createGroupConversation(conversationName)
      : createDirectConversation(conversationName);

    store.dispatch(
      messageAdded({
        conversationId,
        conversation,
        message: {
          id: createMessageId(data.id),
          conversationId,
          senderName: data.name,
          content: decodeEmojis(data.mes),
          createdAt: normalizeChatTimestamp(data.createAt),
          isMe: false,
        },
      }),
    );
  });

  return (next) => (action) => next(action);
};
