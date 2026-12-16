import type { RefObject } from "react";
import {
  Bold,
  Code,
  Heading,
  Italic,
  Link,
  List,
  ListOrdered,
  TextQuote,
  Underline,
  type LucideIcon,
} from "lucide-react";
import { computeMarkdownInsertion } from "../../utils/markdownUtil";

interface ChatToolBarProps {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (nextValue: string) => void;
}

interface ToolItem {
  name: string;
  icon: LucideIcon;
  mode: "wrap" | "line";
  startSymbol: string;
  endSymbol?: string;
}

const MARKDOWN_TOOLS: ToolItem[] = [
  { name: "Tiêu đề (###)", icon: Heading, mode: "line", startSymbol: "### " },
  { name: "In đậm (**text**)", icon: Bold, mode: "wrap", startSymbol: "**" },
  { name: "In nghiêng (*text*)", icon: Italic, mode: "wrap", startSymbol: "*" },
  { name: "Gạch chân (++text++)", icon: Underline, mode: "wrap", startSymbol: "++" },
  { name: "Code (`code`)", icon: Code, mode: "wrap", startSymbol: "`" },
  { name: "Trích dẫn (> text)", icon: TextQuote, mode: "line", startSymbol: "> " },
  { name: "Danh sách (- )", icon: List, mode: "line", startSymbol: "- " },
  { name: "Danh sách số (1. )", icon: ListOrdered, mode: "line", startSymbol: "1. " },
  {
    name: "Chèn liên kết ([text](url))",
    icon: Link,
    mode: "wrap",
    startSymbol: "[",
    endSymbol: "](https://)",
  },
];

export default function ChatToolBar({
  inputRef,
  value,
  onChange,
}: ChatToolBarProps) {
  function handleToolClick(tool: ToolItem) {
    const element = inputRef.current;
    if (!element) return;

    let startSymbol = tool.startSymbol;
    let endSymbol = tool.endSymbol;

    if (tool.mode === "line") {
      const start = element.selectionStart ?? value.length;
      const isStartOfLine = start === 0 || value[start - 1] === "\n";
      startSymbol = isStartOfLine ? tool.startSymbol : `\n${tool.startSymbol}`;
      endSymbol = "";
    }

    const { nextValue, cursorStart, cursorEnd } = computeMarkdownInsertion(
      element,
      value,
      startSymbol,
      endSymbol,
    );

    onChange(nextValue);

    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(cursorStart, cursorEnd);
      element.style.height = "auto";
      element.style.height = `${Math.min(element.scrollHeight, 128)}px`;
    });
  }

  return (
    <div className="mb-2 flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5">
      {MARKDOWN_TOOLS.map((tool) => {
        const Icon = tool.icon;
        return (
          <button
            key={tool.name}
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => handleToolClick(tool)}
            className="rounded-md p-1.5 text-slate-600 dark:text-slate-300 transition-colors hover:bg-white dark:hover:bg-slate-700 hover:text-[#0068ff] dark:hover:text-blue-400 hover:shadow-2xs"
            title={tool.name}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
      <span className="ml-auto hidden px-2 text-[11px] text-slate-400 sm:inline">
        Shift+Enter để xuống dòng
      </span>
    </div>
  );
}
