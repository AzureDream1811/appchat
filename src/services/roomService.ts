import type {
  RoomResponse,
  RoomChatHistory,
  OutRoomResponse,
} from "../types/chat";
import type { HistoryPayload } from "../types/ws";
import { socket } from "./socket";

export function createRoom(roomName: string): Promise<RoomResponse> {
  return socket.request<RoomResponse>("CREATE_ROOM", {
    name: roomName.trim(),
  });
}

export function joinRoom(roomName: string): Promise<RoomResponse> {
  return socket.request<RoomResponse>("JOIN_ROOM", {
    name: roomName.trim(),
  });
}

export function outRoom(roomName: string): Promise<OutRoomResponse> {
  return socket.request<OutRoomResponse>("OUT_ROOM", {
    name: roomName.trim(),
  });
}

export async function getRoomChatMessages(
  roomName: string,
  page = 1,
): Promise<RoomChatHistory> {
  const request: HistoryPayload = { name: roomName.trim(), page };
  return socket.request<RoomChatHistory>("GET_ROOM_CHAT_MES", request);
}
