import type {
  PeopleChatHistory,
  PeopleChatMessages,
  ReceivedChatMessage,
} from "../types/chat";
import type { HistoryPayload, SendChatPayload, WsResponse } from "../types/ws";
import { socket } from "./socket";

type ChatEventListener = (response: WsResponse<unknown>) => void;

export interface IncomingChatMessage extends Omit<ReceivedChatMessage, "id"> {
  id?: number;
}

export async function sendChatMessage(
  type: "room" | "people",
  targetName: string,
  messageContent: string
): Promise<void> {
  const request: SendChatPayload = {
    type,
    to: targetName,
    mes: messageContent.trim(),
  };

  const sent = await socket.send("SEND_CHAT", request);
  if (!sent) {
    throw new Error("Không thể gửi tin nhắn qua Socket.");
  }
}

export function subscribeToChatMessages(
  listener: ChatEventListener,
): () => void {
  return socket.subscribe((response) => {
    if (response.event === "SEND_CHAT") listener(response);
  });
}

export function isReceivedChatMessage(
  value: unknown,
): value is IncomingChatMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    typeof message.name === "string" &&
    typeof message.to === "string" &&
    typeof message.mes === "string" &&
    (message.type === 0 || message.type === 1) &&
    (message.id === undefined || typeof message.id === "number")
  );
}

export async function getDirectChatMessages(
  username: string,
  page = 1,
): Promise<PeopleChatMessages> {
  const request: HistoryPayload = {
    name: username,
    page,
  };

  const response = await socket.request<PeopleChatMessages | PeopleChatHistory>(
    "GET_PEOPLE_CHAT_MES",
    request,
  );

  if (Array.isArray(response)) {
    return response;
  }

  return response.chatData ?? response.chatMess ?? [];
}