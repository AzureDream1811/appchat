import { useState, useRef, useLayoutEffect } from "react";
import { Phone, Video, Info, Smile, Image, Paperclip, Send, X, Crown, Copy, Check, Link2 } from "lucide-react";
import type { Conversation, Message } from "../../types/chat";
import type { RoomMember } from "../../types/chat";
import EmojiPickerPopover from "./EmojiPickerPopover";
import { formatChatTime } from "../../utils/chatMessage";
import { useUpload } from "../../hooks/useUpload";

interface ChatWindowProps {
  conversation: Conversation;
  messages: Message[];
  onSendMessage: (content: string) => void | Promise<void>;
  onToggleInfo?: () => void;
  isInfoOpen?: boolean;
  roomMembers?: RoomMember[];
  roomOwner?: string;
  currentUsername?: string;
  onCloseInfo?: () => void;
  onLeaveRoom?: () => void;
  isLeavingRoom?: boolean;
  canLeaveRoom?: boolean;
  onLoadMore?: () => Promise<void>;
  hasMore?: boolean;
  isLoadingMore?: boolean;
}

function getCloudinaryAsset(
  content: string,
): { type: "image" | "video" | "raw"; url: string } | null {
  try {
    const url = new URL(content.trim());
    if (
      url.protocol !== "https:" ||
      url.hostname !== "res.cloudinary.com"
    ) {
      return null;
    }

    const type = url.pathname.match(/\/(image|video|raw)\/upload\//)?.[1];
    if (type !== "image" && type !== "video" && type !== "raw") return null;
    return { type, url: url.href };
  } catch {
    return null;
  }
}

function MessageContent({ content }: { content: string }) {
  const asset = getCloudinaryAsset(content);
  if (!asset) return content;

  if (asset.type === "image") {
    return (
      <a href={asset.url} target="_blank" rel="noreferrer">
        <img
          src={asset.url}
          alt="Ảnh được chia sẻ"
          className="max-h-80 max-w-full rounded-lg object-contain"
        />
      </a>
    );
  }

  if (asset.type === "raw") {
    const fileName = decodeURIComponent(
      new URL(asset.url).pathname.split("/").pop() ?? "Tải file",
    );
    return (
      <a
        href={asset.url}
        target="_blank"
        rel="noreferrer"
        className="text-current underline underline-offset-2"
      >
        {fileName}
      </a>
    );
  }

  return (
    <video
      src={asset.url}
      controls
      preload="metadata"
      className="max-h-80 max-w-full rounded-lg"
    >
      Trình duyệt không hỗ trợ phát video.
    </video>
  );
}

export default function ChatWindow({
  conversation,
  messages,
  onSendMessage,
  onToggleInfo,
  isInfoOpen = false,
  roomMembers = [],
  roomOwner,
  currentUsername,
  onCloseInfo,
  onLeaveRoom,
  isLeavingRoom = false,
  canLeaveRoom = true,
  onLoadMore,
  hasMore = false,
  isLoadingMore = false,
}: ChatWindowProps) {
  const [inputText, setInputText] = useState("");
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isCopiedLink, setIsCopiedLink] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);
  const { progress, isUploading, startMultipleUpload } = useUpload();
  const inputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const scrollBeforeLoadRef = useRef<{
    conversationId: string;
    height: number;
    top: number;
  } | null>(null);
  const loadingMoreRef = useRef(false);
  const initialScrollDoneRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const previousScroll = scrollBeforeLoadRef.current;
    if (previousScroll?.conversationId === conversation.id) {
      container.scrollTop =
        previousScroll.top + container.scrollHeight - previousScroll.height;
      scrollBeforeLoadRef.current = null;
      return;
    }

    scrollBeforeLoadRef.current = null;

    if (initialScrollDoneRef.current !== conversation.id) {
      if (messages.length === 0) return;
      initialScrollDoneRef.current = conversation.id;
      container.scrollTop = container.scrollHeight;
      return;
    }

    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [conversation.id, messages]);

  async function handleLoadMore() {
    const container = messagesContainerRef.current;
    if (
      !container ||
      !onLoadMore ||
      !hasMore ||
      isLoadingMore ||
      loadingMoreRef.current
    ) {
      return;
    }

    loadingMoreRef.current = true;
    scrollBeforeLoadRef.current = {
      conversationId: conversation.id,
      height: container.scrollHeight,
      top: container.scrollTop,
    };

    try {
      await onLoadMore();
    } catch (error) {
      console.error("Không thể tải thêm tin nhắn cũ:", error);
      scrollBeforeLoadRef.current = null;
    } finally {
      loadingMoreRef.current = false;
      requestAnimationFrame(() => {
        const previousScroll = scrollBeforeLoadRef.current;
        const currentContainer = messagesContainerRef.current;
        if (
          previousScroll?.conversationId === conversation.id &&
          currentContainer
        ) {
          currentContainer.scrollTop =
            previousScroll.top +
            currentContainer.scrollHeight -
            previousScroll.height;
          scrollBeforeLoadRef.current = null;
        }
      });
    }
  }

  function handleMessagesScroll() {
    const container = messagesContainerRef.current;
    if (container && container.scrollTop <= 40) {
      void handleLoadMore();
    }
  }
  function handleSelectEmoji(emoji: string) {
    setInputText((prev) => prev + emoji);
    inputRef.current?.focus();
  }

  const inviteLink =
    conversation.type === "group"
      ? `${window.location.origin}/join-room/${encodeURIComponent(conversation.name)}`
      : "";

  async function handleCopyInviteLink() {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setIsCopiedLink(true);
      window.setTimeout(() => setIsCopiedLink(false), 2000);
    } catch (error) {
      console.error("Không thể sao chép link mời:", error);
    }
  }
  
  async function sendContent(content: string): Promise<boolean> {
    try {
      await onSendMessage(content);
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Không thể gửi tin nhắn.";
      setUploadFeedback({ message, isError: true });
      return false;
    }
  }

  function handleSend() {
    const content = inputText.trim();
    if (!content) return;
    setUploadFeedback(null);
    void sendContent(content);
    setInputText("");
    setIsEmojiOpen(false);
  }

  async function handleFilesSelected(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (files.length === 0) return;

    setUploadFeedback(null);
    const result = await startMultipleUpload("chat-attachments", files);
    if (!result.result) {
      setUploadFeedback({ message: result.message, isError: true });
      return;
    }

    for (const url of result.urls) {
      if (!(await sendContent(url))) return;
    }

    setUploadFeedback({
      message: result.message,
      isError: result.urls.length < files.length,
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }
  return (
    <div className="relative flex-1 min-w-0 h-full flex flex-col bg-[#eef0f3] overflow-hidden">

      <div className="h-16 bg-white border-b border-slate-200 px-5 flex items-center justify-between gap-3 shrink-0 shadow-2xs">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative shrink-0">
            <img
              src={conversation.avatar}
              alt={conversation.name}
              className="w-10 h-10 rounded-full object-cover bg-slate-100 border border-slate-200"
            />
            {conversation.isOnline && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full"></span>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-bold text-slate-800 text-base">{conversation.name}</h3>
            <p className="truncate text-[13px] text-slate-600">
              {conversation.type === "group" ? "Nhóm trò chuyện" : conversation.isOnline ? "Đang hoạt động" : "Truy cập gần đây"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
            title="Cuộc gọi thoại"
          >
            <Phone className="w-5 h-5" />
          </button>
          <button
            type="button"
            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
            title="Cuộc gọi video"
          >
            <Video className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onToggleInfo}
            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
            title="Thông tin hội thoại"
          >
            <Info className="w-5 h-5" />
          </button>
        </div>
      </div>

      {isInfoOpen && conversation.type === "group" && (
        <aside className="absolute right-0 top-0 bottom-0 z-30 flex w-80 flex-col border-l border-slate-200 bg-white shadow-xl">
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4">
            <div>
              <h3 className="font-bold text-slate-800">Thông tin phòng</h3>
              <p className="text-xs text-slate-500">{roomMembers.length} thành viên</p>
            </div>
            <button
              type="button"
              onClick={onCloseInfo}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              title="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <p className="mb-3 text-sm font-semibold text-slate-700">
              Thành viên hiện tại
            </p>
            {roomMembers.length === 0 ? (
              <p className="text-sm text-slate-400">Không có thành viên.</p>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {roomMembers.map((member) => {
                  const isOwner =
                    Boolean(roomOwner) &&
                    member.name.toLowerCase() === roomOwner?.toLowerCase();
                  const isCurrentUser =
                    Boolean(currentUsername) &&
                    member.name.toLowerCase() === currentUsername?.toLowerCase();

                  return (
                    <div
                      key={`${member.id}-${member.name}`}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 hover:bg-slate-50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-600">
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="truncate text-sm font-medium text-slate-700">
                          {member.name}
                          {isCurrentUser && (
                            <span className="ml-1 text-xs font-normal text-slate-400">
                              (Bạn)
                            </span>
                          )}
                        </span>
                      </div>

                      {isOwner && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200/80">
                          <Crown className="h-3 w-3" />
                          Trưởng nhóm
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-5 border-t border-slate-200 pt-4">
              <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <Link2 className="h-4 w-4 text-[#0068ff]" />
                <span>Link tham gia nhóm</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
                <p
                  className="flex-1 truncate text-xs text-slate-600 select-text"
                  title={inviteLink}
                >
                  {inviteLink}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyInviteLink()}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    isCopiedLink
                      ? "bg-emerald-500 text-white"
                      : "bg-[#0068ff] text-white hover:bg-blue-700"
                  }`}
                  title="Sao chép link mời"
                >
                  {isCopiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Đã chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Sao chép
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={onLeaveRoom}
                disabled={!canLeaveRoom || isLeavingRoom}
                className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLeavingRoom
                  ? "Đang rời phòng..."
                  : canLeaveRoom
                    ? "Rời phòng"
                    : "Chủ phòng không thể rời"}
              </button>
            </div>
          </div>
        </aside>
      )}

      <div
        ref={messagesContainerRef}
        onScroll={handleMessagesScroll}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {(hasMore || isLoadingMore) && (
          <div className="flex justify-center">
            {isLoadingMore ? (
              <span className="text-sm text-slate-500">
                Đang tải tin nhắn cũ...
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void handleLoadMore()}
                className="rounded-md px-3 py-1 text-sm font-medium text-blue-600 hover:bg-white"
              >
                Tải tin nhắn cũ hơn
              </button>
            )}
          </div>
        )}
        {messages.map((msg) => {
          if (msg.isMe) {
            return (
              <div key={msg.id} className="flex justify-end items-end gap-2">
                <span className="text-[11px] text-slate-400 mb-1">{formatChatTime(msg.createdAt)}</span>
                <div className="max-w-[70%] md:max-w-[60%] bg-[#0068ff] text-white px-4 py-2.5 rounded-2xl rounded-br-xs shadow-xs break-words text-base leading-relaxed">
                  <MessageContent content={msg.content} />
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex items-start gap-2.5">
              {msg.senderAvatar ? (
                <img
                  src={msg.senderAvatar}
                  alt={msg.senderName}
                  className="w-8 h-8 rounded-full object-cover bg-slate-200 shrink-0 mt-1"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-300 flex items-center justify-center text-xs font-bold text-slate-600 shrink-0 mt-1">
                  {msg.senderName.charAt(0)}
                </div>
              )}
              <div className="max-w-[70%] md:max-w-[60%]">
                {conversation.type === "group" && (
                  <p className="text-[11px] text-slate-500 font-semibold mb-1 ml-1">
                    {msg.senderName}
                  </p>
                )}
                <div className="flex items-end gap-2">
                  <div className="bg-white text-slate-800 px-4 py-2.5 rounded-2xl rounded-bl-xs border border-slate-100 shadow-2xs break-words text-base leading-relaxed">
                    <MessageContent content={msg.content} />
                  </div>
                  <span className="text-[11px] text-slate-400 mb-1">{formatChatTime(msg.createdAt)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="relative bg-white border-t border-slate-200 p-3 shrink-0">
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => void handleFilesSelected(event)}
        />
        <input
          ref={attachmentInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(event) => void handleFilesSelected(event)}
        />
        <EmojiPickerPopover
          isOpen={isEmojiOpen}
          onClose={() => setIsEmojiOpen(false)}
          onSelectEmoji={handleSelectEmoji}
        />

        <div className="flex items-center gap-1 mb-2 px-1">
          <button
            type="button"
            onClick={() => setIsEmojiOpen((prev) => !prev)}
            className={`p-1.5 rounded-md transition-colors ${
              isEmojiOpen
                ? "text-[#0068ff] bg-blue-50"
                : "text-slate-500 hover:text-blue-600 hover:bg-slate-100"
            }`}
            title="Biểu tượng cảm xúc & Sticker"
          >
            <Smile className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            disabled={isUploading}
            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-md transition-colors"
            title="Gửi hình ảnh"
            aria-label="Chọn hình ảnh"
          >
            <Image className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => attachmentInputRef.current?.click()}
            disabled={isUploading}
            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-md transition-colors disabled:opacity-50"
            title="Đính kèm tập tin"
            aria-label="Chọn hình ảnh hoặc video"
          >
            <Paperclip className="w-5 h-5" />
          </button>
        </div>

        {isUploading && (
          <p className="mb-2 px-1 text-sm text-slate-500" role="status">
            Đang tải file lên... {progress}%
          </p>
        )}
        {uploadFeedback && (
          <p
            className={`mb-2 px-1 text-sm ${
              uploadFeedback.isError ? "text-rose-600" : "text-emerald-600"
            }`}
            role={uploadFeedback.isError ? "alert" : "status"}
          >
            {uploadFeedback.message}
          </p>
        )}

        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Nhập tin nhắn tới ${conversation.name}... (Nhấn Enter để gửi)`}
            className="flex-1 bg-slate-100 text-slate-800 placeholder-slate-400 text-base px-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all"
          />

          <button
            type="button"
            onClick={handleSend}
            disabled={!inputText.trim()}
            className="w-10 h-10 rounded-xl bg-[#0068ff] hover:bg-blue-700 active:scale-95 text-white flex items-center justify-center transition-all disabled:opacity-40 disabled:pointer-events-none shadow-md shadow-blue-500/20"
            title="Gửi tin nhắn"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

    </div>
  );
}