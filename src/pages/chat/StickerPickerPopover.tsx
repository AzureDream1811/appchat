import { useEffect, useMemo, useRef, useState } from "react";
import { Clock4, Flame, Heart, PawPrint, Search, X } from "lucide-react";
import {
  STICKER_CATEGORIES,
  STICKER_LIST,
  loadStickerHistory,
  saveStickerToHistory,
  type StickerCategory,
  type StickerItem,
} from "../../constants/Stickers";

interface StickerPickerPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSticker: (sticker: StickerItem) => void;
}

const CATEGORY_ICONS: Record<StickerCategory["key"], typeof Clock4> = {
  history: Clock4,
  emotions: Heart,
  animals: PawPrint,
  reactions: Flame,
};

export default function StickerPickerPopover({
  isOpen,
  onClose,
  onSelectSticker,
}: StickerPickerPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] =
    useState<StickerCategory["key"]>("emotions");
  const [searchTerm, setSearchTerm] = useState("");
  const [historyTick, setHistoryTick] = useState(0);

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

  const visibleStickers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (query) {
      return STICKER_LIST.filter(
        (item) =>
          item.label.toLowerCase().includes(query) ||
          item.keywords.some((kw) => kw.includes(query)),
      );
    }

    if (activeCategory === "history") {
      return loadStickerHistory();
    }

    return STICKER_LIST.filter((item) => item.category === activeCategory);
  }, [activeCategory, searchTerm, historyTick, isOpen]);

  if (!isOpen) return null;

  function handlePick(sticker: StickerItem) {
    saveStickerToHistory(sticker.id);
    setHistoryTick((prev) => prev + 1);
    onSelectSticker(sticker);
    onClose();
  }

  return (
    <div
      ref={popoverRef}
      className="absolute bottom-full left-3 mb-2 z-50 w-80 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/80 px-3 py-2">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Sticker
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          title="Đóng"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="p-2.5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm sticker (vd: mèo, cười, tim)..."
            className="w-full bg-transparent text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="h-60 overflow-y-auto p-2.5">
        {visibleStickers.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400">
            {activeCategory === "history" && !searchTerm.trim()
              ? "Chưa có sticker nào được sử dụng gần đây."
              : "Không tìm thấy sticker phù hợp."}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {visibleStickers.map((sticker) => (
              <button
                key={sticker.id}
                type="button"
                onClick={() => handlePick(sticker)}
                className="group flex flex-col items-center justify-center rounded-xl p-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title={sticker.label}
              >
                <img
                  src={sticker.url}
                  alt={sticker.label}
                  loading="lazy"
                  className="h-12 w-12 object-contain transition-transform group-hover:scale-110"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-around border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/60 px-2 py-1.5">
        {STICKER_CATEGORIES.map((category) => {
          const Icon = CATEGORY_ICONS[category.key];
          const isActive = !searchTerm.trim() && activeCategory === category.key;
          return (
            <button
              key={category.key}
              type="button"
              onClick={() => {
                setSearchTerm("");
                setActiveCategory(category.key);
              }}
              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-blue-50 dark:bg-blue-500/20 text-[#0068ff] dark:text-blue-400"
                  : "text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700"
              }`}
              title={category.label}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{category.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
