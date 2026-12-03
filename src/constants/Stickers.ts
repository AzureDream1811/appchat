export interface StickerItem {
  id: string;
  label: string;
  url: string;
  category: "emotions" | "animals" | "reactions";
  keywords: string[];
}

export interface StickerCategory {
  key: "history" | "emotions" | "animals" | "reactions";
  label: string;
}

const TWEMOJI_BASE =
  "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg";

export const STICKER_CATEGORIES: StickerCategory[] = [
  { key: "history", label: "Gần đây" },
  { key: "emotions", label: "Cảm xúc" },
  { key: "animals", label: "Thú cưng" },
  { key: "reactions", label: "Phản ứng" },
];

export const STICKER_LIST: StickerItem[] = [
  {
    id: "haha",
    label: "Cười lớn",
    url: `${TWEMOJI_BASE}/1f602.svg`,
    category: "emotions",
    keywords: ["cuoi", "haha", "vui", "laugh", "lol"],
  },
  {
    id: "love",
    label: "Yêu thích",
    url: `${TWEMOJI_BASE}/1f60d.svg`,
    category: "emotions",
    keywords: ["yeu", "love", "tim", "heart", "thich"],
  },
  {
    id: "kiss",
    label: "Hôn gió",
    url: `${TWEMOJI_BASE}/1f618.svg`,
    category: "emotions",
    keywords: ["hon", "kiss", "yeu", "love"],
  },
  {
    id: "cool",
    label: "Ngầu",
    url: `${TWEMOJI_BASE}/1f60e.svg`,
    category: "emotions",
    keywords: ["ngau", "cool", "kinh", "chat"],
  },
  {
    id: "cry",
    label: "Khóc ròng",
    url: `${TWEMOJI_BASE}/1f62d.svg`,
    category: "emotions",
    keywords: ["khoc", "buon", "cry", "sad"],
  },
  {
    id: "angry",
    label: "Giận dữ",
    url: `${TWEMOJI_BASE}/1f621.svg`,
    category: "emotions",
    keywords: ["gian", "tuc", "angry", "mad"],
  },
  {
    id: "shock",
    label: "Hoảng hốt",
    url: `${TWEMOJI_BASE}/1f631.svg`,
    category: "emotions",
    keywords: ["soc", "hoang", "wow", "shock"],
  },
  {
    id: "sleepy",
    label: "Buồn ngủ",
    url: `${TWEMOJI_BASE}/1f634.svg`,
    category: "emotions",
    keywords: ["ngu", "met", "sleep", "zzz"],
  },

  {
    id: "cat-love",
    label: "Mèo yêu",
    url: `${TWEMOJI_BASE}/1f63b.svg`,
    category: "animals",
    keywords: ["meo", "cat", "yeu", "love"],
  },
  {
    id: "cat-laugh",
    label: "Mèo cười",
    url: `${TWEMOJI_BASE}/1f639.svg`,
    category: "animals",
    keywords: ["meo", "cat", "cuoi", "haha"],
  },
  {
    id: "dog",
    label: "Cún con",
    url: `${TWEMOJI_BASE}/1f436.svg`,
    category: "animals",
    keywords: ["cho", "cun", "dog", "puppy"],
  },
  {
    id: "rabbit",
    label: "Thỏ trắng",
    url: `${TWEMOJI_BASE}/1f430.svg`,
    category: "animals",
    keywords: ["tho", "rabbit", "bunny"],
  },
  {
    id: "bear",
    label: "Gấu nâu",
    url: `${TWEMOJI_BASE}/1f43b.svg`,
    category: "animals",
    keywords: ["gau", "bear", "cute"],
  },
  {
    id: "panda",
    label: "Gấu trúc",
    url: `${TWEMOJI_BASE}/1f43c.svg`,
    category: "animals",
    keywords: ["gau truc", "panda", "cute"],
  },
  {
    id: "frog",
    label: "Ếch xanh",
    url: `${TWEMOJI_BASE}/1f438.svg`,
    category: "animals",
    keywords: ["ech", "frog", "meme"],
  },
  {
    id: "unicorn",
    label: "Kỳ lân",
    url: `${TWEMOJI_BASE}/1f984.svg`,
    category: "animals",
    keywords: ["ky lan", "unicorn", "cute"],
  },

  {
    id: "thumbs-up",
    label: "Tuyệt vời",
    url: `${TWEMOJI_BASE}/1f44d.svg`,
    category: "reactions",
    keywords: ["like", "ok", "tot", "tuyet", "dong y"],
  },
  {
    id: "clap",
    label: "Vỗ tay",
    url: `${TWEMOJI_BASE}/1f44f.svg`,
    category: "reactions",
    keywords: ["vo tay", "clap", "chuc mung", "gioi"],
  },
  {
    id: "fire",
    label: "Cháy quá",
    url: `${TWEMOJI_BASE}/1f525.svg`,
    category: "reactions",
    keywords: ["chay", "lua", "fire", "hot"],
  },
  {
    id: "heart",
    label: "Thả tim",
    url: `${TWEMOJI_BASE}/2764.svg`,
    category: "reactions",
    keywords: ["tim", "yeu", "heart", "love"],
  },
  {
    id: "party",
    label: "Chúc mừng",
    url: `${TWEMOJI_BASE}/1f389.svg`,
    category: "reactions",
    keywords: ["chuc mung", "party", "phao hoa"],
  },
  {
    id: "pray",
    label: "Cảm ơn",
    url: `${TWEMOJI_BASE}/1f64f.svg`,
    category: "reactions",
    keywords: ["cam on", "xin loi", "thanks", "please"],
  },
  {
    id: "hundred",
    label: "100 điểm",
    url: `${TWEMOJI_BASE}/1f4af.svg`,
    category: "reactions",
    keywords: ["100", "chuan", "diem", "perfect"],
  },
  {
    id: "wave",
    label: "Xin chào",
    url: `${TWEMOJI_BASE}/1f44b.svg`,
    category: "reactions",
    keywords: ["chao", "hi", "hello", "bye", "wave"],
  },
];

const STICKER_MAP = new Map<string, StickerItem>(
  STICKER_LIST.map((item) => [item.id, item]),
);

const STICKER_HISTORY_KEY = "appchat.stickerHistory";
const MAX_STICKER_HISTORY = 16;

export function formatStickerMessage(stickerId: string): string {
  return `[sticker:${stickerId}]`;
}

export function parseStickerMessage(content: string): StickerItem | null {
  const match = content.trim().match(/^\[sticker:([a-z0-9-]+)\]$/i);
  if (!match) return null;
  return STICKER_MAP.get(match[1].toLowerCase()) ?? null;
}

export function loadStickerHistory(): StickerItem[] {
  try {
    const raw = localStorage.getItem(STICKER_HISTORY_KEY);
    if (!raw) return [];
    const ids = JSON.parse(raw) as unknown;
    if (!Array.isArray(ids)) return [];
    return ids
      .map((id) => (typeof id === "string" ? STICKER_MAP.get(id) : undefined))
      .filter((item): item is StickerItem => Boolean(item));
  } catch {
    return [];
  }
}

export function saveStickerToHistory(stickerId: string): void {
  try {
    const current = loadStickerHistory().map((item) => item.id);
    const next = [stickerId, ...current.filter((id) => id !== stickerId)].slice(
      0,
      MAX_STICKER_HISTORY,
    );
    localStorage.setItem(STICKER_HISTORY_KEY, JSON.stringify(next));
  } catch {
  }
}
