import {
  useCallback,
  useMemo,
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
} from "react";
import { Phone, Video, Info, Smile, Sticker, Image, Paperclip, Send, X, Crown, Copy, Check, Link2, FileText, Download, ImageOff, Type } from "lucide-react";
import type { Conversation, Message } from "../../types/chat";
import type { RoomMember } from "../../types/chat";
import EmojiPickerPopover from "./EmojiPickerPopover";
import StickerPickerPopover from "./StickerPickerPopover";
import ChatToolBar from "./ChatToolBar";
import ImageLightboxModal from "./ImageLightboxModal";
import MarkdownMessage from "./MarkdownMessage";
import {
  formatStickerMessage,
  parseStickerMessage,
  type StickerItem,
} from "../../constants/Stickers";
import { formatChatTime } from "../../utils/chatMessage";
import { downloadMediaAsset, getCloudinaryAsset, type MediaAsset } from "../../utils/mediaAsset";
import { useUpload } from "../../hooks/useUpload";
import { toast } from "sonner";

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

function MessageContent({
  content,
  isMe,
  onOpenImage,
}: {
  content: string;
  isMe: boolean;
  onOpenImage?: (url: string) => void;
}) {
  const sticker = parseStickerMessage(content);
  if (sticker) {
    return (
      <img
        src={sticker.url}
        alt={sticker.label}
        title={sticker.label}
        className="w-28 h-28 object-contain select-none"
      />
    );
  }

  const asset = getCloudinaryAsset(content);
  if (!asset) return <MarkdownMessage content={content} isMe={isMe} />;

  if (asset.type === "image") {
    return (
      <button
        type="button"
        onClick={() => onOpenImage?.(asset.url)}
        className="block cursor-zoom-in overflow-hidden rounded-lg"
        title="Nhấn để phóng to ảnh"
      >
        <img
          src={asset.url}
          alt={asset.fileName}
          className="max-h-80 max-w-full rounded-lg object-contain transition-opacity hover:opacity-95"
        />
      </button>
    );
  }

  if (asset.type === "raw") {
    return (
      <button
        type="button"
        onClick={() => void downloadMediaAsset(asset.url, asset.fileName)}
        className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm font-medium transition-colors ${
          isMe
            ? "bg-white/15 text-white hover:bg-white/25"
            : "bg-slate-100 text-slate-800 hover:bg-slate-200"
        }`}
        title="Nhấn để tải tệp"
      >
        <FileText className="h-4 w-4 shrink-0" />
        <span className="max-w-52 truncate underline underline-offset-2">
          {asset.fileName}
        </span>
        <Download className="h-3.5 w-3.5 shrink-0 opacity-80" />
      </button>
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
  const [isStickerOpen, setIsStickerOpen] = useState(false);
  const [isToolbarOpen, setIsToolbarOpen] = useState(false);
  const [isCopiedLink, setIsCopiedLink] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const { progress, isUploading, startMultipleUpload } = useUpload();

  const { conversationImages, conversationVideos, conversationFiles } = useMemo(() => {
    const images: MediaAsset[] = [];
    const videos: MediaAsset[] = [];
    const files: MediaAsset[] = [];

    for (const msg of messages) {
      const asset = getCloudinaryAsset(msg.content);
      if (!asset) continue;
      if (asset.type === "image") images.push(asset);
      else if (asset.type === "video") videos.push(asset);
      else files.push(asset);
    }

    return {
      conversationImages: images,
      conversationVideos: videos,
      conversationFiles: files,
    };
  }, [messages]);

  function openImageByUrl(url: string) {
    const index = conversationImages.findIndex((item) => item.url === url);
    if (index !== -1) setLightboxIndex(index);
  }
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const scrollBeforeLoadRef = useRef<{
    conversationId: string;
    height: number;
    top: number;
  } | null>(null);
  const loadingMoreRef = useRef(false);
  const autoLoadPausedRef = useRef(false);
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

  const handleLoadMore = useCallback(async (isAutomatic = false) => {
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

    if (!isAutomatic) autoLoadPausedRef.current = false;
    loadingMoreRef.current = true;
    scrollBeforeLoadRef.current = {
      conversationId: conversation.id,
      height: container.scrollHeight,
      top: container.scrollTop,
    };

    try {
      await onLoadMore();
      autoLoadPausedRef.current = false;
    } catch (error) {
      console.error("Không thể tải thêm tin nhắn cũ:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Không thể tải thêm tin nhắn cũ.",
      );
      autoLoadPausedRef.current = true;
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
  }, [conversation.id, hasMore, isLoadingMore, onLoadMore]);

  useEffect(() => {
    if (
      !hasMore ||
      isLoadingMore ||
      loadingMoreRef.current ||
      autoLoadPausedRef.current
    ) {
      return;
    }

    void handleLoadMore(true);
  }, [hasMore, isLoadingMore, messages.length, handleLoadMore]);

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

  function handleSelectSticker(sticker: StickerItem) {
    void sendContent(formatStickerMessage(sticker.id));
    setIsStickerOpen(false);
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
      toast.success("Đã sao chép link mời.");
      window.setTimeout(() => setIsCopiedLink(false), 2000);
    } catch (error) {
      console.error("Không thể sao chép link mời:", error);
      toast.error("Không thể sao chép link mời.");
    }
  }
  
  async function sendContent(content: string): Promise<boolean> {
    try {
      await onSendMessage(content);
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Không thể gửi tin nhắn.";
      toast.error(message);
      return false;
    }
  }

  function handleSend() {
    const content = inputText.trim();
    if (!content) return;
    void sendContent(content);
    setInputText("");
    setIsEmojiOpen(false);
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }
  }

  async function handleFilesSelected(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (files.length === 0) return;

    const result = await startMultipleUpload("chat-attachments", files);
    if (!result.result) {
      toast.error(result.message);
      return;
    }

    for (const url of result.urls) {
      if (!(await sendContent(url))) return;
    }

    if (result.urls.length < files.length) {
      toast.warning(result.message);
    } else {
      toast.success(result.message);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }
  return (
    <div className="relative flex-1 min-w-0 h-full flex flex-col bg-[#eef0f3] dark:bg-slate-950 overflow-hidden transition-colors">

      <div className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-5 flex items-center justify-between gap-3 shrink-0 shadow-2xs">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative shrink-0">
            <img
              src={conversation.avatar}
              alt={conversation.name}
              className="w-10 h-10 rounded-full object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            {conversation.isOnline && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full"></span>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-bold text-slate-800 dark:text-slate-100 text-base">{conversation.name}</h3>
            <p className="truncate text-[13px] text-slate-600 dark:text-slate-400">
              {conversation.type === "group" ? "Nhóm trò chuyện" : conversation.isOnline ? "Đang hoạt động" : "Truy cập gần đây"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => toast.info("Tính năng gọi thoại đang phát triển.")}
            className="p-2 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="Cuộc gọi thoại"
          >
            <Phone className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => toast.info("Tính năng gọi video đang phát triển.")}
            className="p-2 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="Cuộc gọi video"
          >
            <Video className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onToggleInfo}
            className={`p-2 rounded-lg transition-colors ${
              isInfoOpen
                ? "text-[#0068ff] bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400"
                : "text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
            title="Thông tin hội thoại"
          >
            <Info className="w-5 h-5" />
          </button>
        </div>
      </div>

      {isInfoOpen && (
        <aside className="absolute right-0 top-0 bottom-0 z-30 flex w-80 flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-100">
                {conversation.type === "group" ? "Thông tin phòng" : "Thông tin hội thoại"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {conversation.type === "group"
                  ? `${roomMembers.length} thành viên`
                  : conversation.name}
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseInfo}
              className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {conversation.type === "group" ? (
              <>
                <div>
                  <p className="mb-3 text-sm font-semibold text-slate-700">
                    Thành viên hiện tại
                  </p>
                  {roomMembers.length === 0 ? (
                    <p className="text-sm text-slate-400">Không có thành viên.</p>
                  ) : (
                    <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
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
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                                <Crown className="h-3 w-3" />
                                Trưởng nhóm
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-200 pt-4">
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
              </>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                <img
                  src={conversation.avatar}
                  alt={conversation.name}
                  className="h-12 w-12 shrink-0 rounded-full border border-slate-200 bg-white object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-800">
                    {conversation.name}
                  </p>
                  <p className="text-xs text-slate-500">Trò chuyện 1-1</p>
                </div>
              </div>
            )}

            <div className="border-t border-slate-200 pt-4">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">
                  Ảnh & Video
                </p>
                <span className="text-xs text-slate-400">
                  {conversationImages.length + conversationVideos.length}
                </span>
              </div>

              {conversationImages.length === 0 && conversationVideos.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 py-5 text-center">
                  <ImageOff className="mb-1.5 h-6 w-6 text-slate-400" />
                  <p className="text-xs text-slate-400">Chưa có ảnh hoặc video nào.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {conversationImages.length > 0 && (
                    <div className="grid max-h-48 grid-cols-3 gap-1.5 overflow-y-auto pr-0.5">
                      {[...conversationImages].reverse().map((img, revIdx) => {
                        const actualIndex = conversationImages.length - 1 - revIdx;
                        return (
                          <button
                            key={`${img.url}-${actualIndex}`}
                            type="button"
                            onClick={() => setLightboxIndex(actualIndex)}
                            className="aspect-square overflow-hidden rounded-lg border border-slate-100 bg-slate-100 transition-opacity hover:opacity-85 cursor-zoom-in"
                            title={img.fileName}
                          >
                            <img
                              src={img.url}
                              alt={img.fileName}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {conversationVideos.length > 0 && (
                    <div className="space-y-1.5">
                      {[...conversationVideos].reverse().map((video, idx) => (
                        <a
                          key={`${video.url}-${idx}`}
                          href={video.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <span className="truncate">🎬 {video.fileName}</span>
                          <span className="shrink-0 text-[#0068ff]">Mở</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">
                  Tệp đã gửi
                </p>
                <span className="text-xs text-slate-400">
                  {conversationFiles.length}
                </span>
              </div>

              {conversationFiles.length === 0 ? (
                <p className="rounded-xl bg-slate-50 py-3 text-center text-xs text-slate-400">
                  Chưa có tệp nào.
                </p>
              ) : (
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-0.5">
                  {[...conversationFiles].reverse().map((file, idx) => (
                    <button
                      key={`${file.url}-${idx}`}
                      type="button"
                      onClick={() => void downloadMediaAsset(file.url, file.fileName)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
                      title={`Tải xuống ${file.fileName}`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-[#0068ff]" />
                        <span className="truncate">{file.fileName}</span>
                      </span>
                      <Download className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {conversation.type === "group" && (
              <div className="border-t border-slate-200 pt-4">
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
            )}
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
          const isSticker = Boolean(parseStickerMessage(msg.content));

          if (msg.isMe) {
            return (
              <div key={msg.id} className="flex justify-end items-end gap-2">
                <span className="text-[11px] text-slate-400 mb-1">{formatChatTime(msg.createdAt)}</span>
                <div
                  className={
                    isSticker
                      ? "p-1"
                      : "max-w-[70%] md:max-w-[60%] bg-[#0068ff] text-white px-4 py-2.5 rounded-2xl rounded-br-xs shadow-xs break-words text-base leading-relaxed"
                  }
                >
                  <MessageContent
                    content={msg.content}
                    isMe={true}
                    onOpenImage={openImageByUrl}
                  />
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
                  <div
                    className={
                      isSticker
                        ? "p-1"
                        : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-4 py-2.5 rounded-2xl rounded-bl-xs border border-slate-100 dark:border-slate-700 shadow-2xs break-words text-base leading-relaxed"
                    }
                  >
                    <MessageContent
                      content={msg.content}
                      isMe={false}
                      onOpenImage={openImageByUrl}
                    />
                  </div>
                  <span className="text-[11px] text-slate-400 mb-1">{formatChatTime(msg.createdAt)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="relative bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-3 shrink-0 transition-colors">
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
        <StickerPickerPopover
          isOpen={isStickerOpen}
          onClose={() => setIsStickerOpen(false)}
          onSelectSticker={handleSelectSticker}
        />

        <div className="flex items-center gap-1 mb-2 px-1">
          <button
            type="button"
            onClick={() => {
              setIsStickerOpen(false);
              setIsEmojiOpen((prev) => !prev);
            }}
            className={`p-1.5 rounded-md transition-colors ${
              isEmojiOpen
                ? "text-[#0068ff] bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400"
                : "text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
            title="Biểu tượng cảm xúc"
          >
            <Smile className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsEmojiOpen(false);
              setIsStickerOpen((prev) => !prev);
            }}
            className={`p-1.5 rounded-md transition-colors ${
              isStickerOpen
                ? "text-[#0068ff] bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400"
                : "text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
            title="Gửi Sticker"
          >
            <Sticker className="w-5 h-5" />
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
          <button
            type="button"
            onClick={() => setIsToolbarOpen((prev) => !prev)}
            className={`p-1.5 rounded-md transition-colors ${
              isToolbarOpen
                ? "text-[#0068ff] bg-blue-50"
                : "text-slate-500 hover:text-blue-600 hover:bg-slate-100"
            }`}
            title="Định dạng văn bản (Markdown)"
            aria-label="Bật thanh định dạng văn bản"
          >
            <Type className="w-5 h-5" />
          </button>
        </div>

        {isToolbarOpen && (
          <ChatToolBar
            inputRef={inputRef}
            value={inputText}
            onChange={setInputText}
          />
        )}

        {isUploading && (
          <p className="mb-2 px-1 text-sm text-slate-500" role="status">
            Đang tải file lên... {progress}%
          </p>
        )}
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            rows={1}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
            }}
            onKeyDown={handleKeyDown}
            placeholder={`Nhập tin nhắn tới ${conversation.name}... (Nhấn Enter để gửi)`}
            className="flex-1 max-h-32 overflow-y-auto resize-none bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 text-base px-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white dark:focus:bg-slate-700 transition-all"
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

      <ImageLightboxModal
        images={conversationImages}
        activeIndex={lightboxIndex}
        conversationName={conversation.name}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />

    </div>
  );
}