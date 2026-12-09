import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { downloadMediaAsset, type MediaAsset } from "../../utils/mediaAsset";

interface ImageLightboxModalProps {
  images: MediaAsset[];
  activeIndex: number | null;
  conversationName: string;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}

export default function ImageLightboxModal({
  images,
  activeIndex,
  conversationName,
  onChangeIndex,
  onClose,
}: ImageLightboxModalProps) {
  if (activeIndex === null || !images[activeIndex]) return null;

  return (
    <LightboxViewer
      key={`${activeIndex}-${images[activeIndex].url}`}
      images={images}
      activeIndex={activeIndex}
      conversationName={conversationName}
      onChangeIndex={onChangeIndex}
      onClose={onClose}
    />
  );
}

function LightboxViewer({
  images,
  activeIndex,
  conversationName,
  onChangeIndex,
  onClose,
}: {
  images: MediaAsset[];
  activeIndex: number;
  conversationName: string;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}) {
  const [scale, setScale] = useState(1);
  const current = images[activeIndex];
  const canPrev = activeIndex > 0;
  const canNext = activeIndex < images.length - 1;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowLeft" && canPrev) onChangeIndex(activeIndex - 1);
      else if (event.key === "ArrowRight" && canNext) onChangeIndex(activeIndex + 1);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, canNext, canPrev, onChangeIndex, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/90 text-white select-none"
      onClick={onClose}
    >
      <div
        className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{conversationName}</p>
          <p className="truncate text-xs text-white/60">
            {current.fileName} ({activeIndex + 1}/{images.length})
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          title="Đóng (Esc)"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden p-4"
        onClick={(event) => event.stopPropagation()}
      >
        {canPrev && (
          <button
            type="button"
            onClick={() => onChangeIndex(activeIndex - 1)}
            className="absolute left-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-white/20"
            title="Ảnh trước"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        <img
          src={current.url}
          alt={current.fileName}
          onClick={() => setScale((prev) => (prev === 1 ? 1.8 : 1))}
          style={{ transform: `scale(${scale})` }}
          className={`max-h-[72vh] max-w-[85vw] rounded-lg object-contain transition-transform duration-200 ${
            scale > 1 ? "cursor-zoom-out" : "cursor-zoom-in"
          }`}
        />

        {canNext && (
          <button
            type="button"
            onClick={() => onChangeIndex(activeIndex + 1)}
            className="absolute right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-white/20"
            title="Ảnh tiếp theo"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      <div
        className="shrink-0 border-t border-white/10 bg-black/60 px-4 py-3"
        onClick={(event) => event.stopPropagation()}
      >
        {images.length > 1 && (
          <div className="mb-3 flex items-center justify-center gap-2 overflow-x-auto pb-1">
            {images.map((item, index) => (
              <button
                key={`${item.url}-${index}`}
                type="button"
                onClick={() => onChangeIndex(index)}
                className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                  index === activeIndex
                    ? "border-[#0068ff] opacity-100 scale-105"
                    : "border-transparent opacity-50 hover:opacity-80"
                }`}
              >
                <img
                  src={item.url}
                  alt={item.fileName}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setScale((prev) => Math.max(0.5, Number((prev - 0.25).toFixed(2))))}
            className="rounded-lg p-2 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            title="Thu nhỏ"
          >
            <ZoomOut className="h-5 w-5" />
          </button>
          <span className="min-w-12 text-center text-xs font-medium text-white/75">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((prev) => Math.min(3, Number((prev + 0.25).toFixed(2))))}
            className="rounded-lg p-2 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            title="Phóng to"
          >
            <ZoomIn className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1)}
            className="rounded-lg p-2 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            title="Kích thước gốc"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <div className="mx-1 h-5 w-px bg-white/20" />
          <button
            type="button"
            onClick={() => void downloadMediaAsset(current.url, current.fileName)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-600"
            title="Tải ảnh xuống"
          >
            <Download className="h-4 w-4" />
            Tải xuống
          </button>
        </div>
      </div>
    </div>
  );
}
