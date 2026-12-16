import { useEffect, useRef } from "react";
import EmojiPicker, {
  Categories,
  Theme,
  type EmojiClickData,
} from "emoji-picker-react";
import { X } from "lucide-react";
import { useAppSelector } from "../../hooks/useAppSelector";

interface EmojiPickerPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectEmoji: (emoji: string) => void;
}

export default function EmojiPickerPopover({
  isOpen,
  onClose,
  onSelectEmoji,
}: EmojiPickerPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const themeMode = useAppSelector((state) => state.theme.mode);
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={popoverRef}
      className="absolute bottom-14 left-2 z-50 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-3 py-2">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Biểu tượng cảm xúc
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          title="Đóng"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <EmojiPicker
        theme={themeMode === "dark" ? Theme.DARK : Theme.LIGHT}
        width={350}
        height={400}
        searchPlaceholder="Tìm kiếm biểu tượng..."
        lazyLoadEmojis
        previewConfig={{
          showPreview: false, 
        }}
        categories={[
          { category: Categories.SUGGESTED, name: "Hay dùng" },
          { category: Categories.SMILEYS_PEOPLE, name: "Mặt cười & Người" },
          { category: Categories.ANIMALS_NATURE, name: "Động vật" },
          { category: Categories.FOOD_DRINK, name: "Ăn uống" },
          { category: Categories.TRAVEL_PLACES, name: "Du lịch" },
          { category: Categories.ACTIVITIES, name: "Hoạt động" },
          { category: Categories.OBJECTS, name: "Đồ vật" },
          { category: Categories.SYMBOLS, name: "Biểu tượng" },
          { category: Categories.FLAGS, name: "Cờ" },
        ]}
        onEmojiClick={(emojiData: EmojiClickData) => {
          onSelectEmoji(emojiData.emoji);
        }}
      />
    </div>
  );
}