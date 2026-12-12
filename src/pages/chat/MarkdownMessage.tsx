import type { ElementType, ReactNode } from "react";
import type { MarkdownOptions } from "simple-customize-markdown-converter";
import {
  createPlugin,
  MarkdownComponent,
} from "simple-customize-markdown-converter/react";

function createMarkdownOptions(isMe: boolean): MarkdownOptions<ReactNode> {
  return {
    renderOptions: {
      elements: {
        Header: (node, children) => {
          const level = node.level ?? 6;
          const headerStyles: Record<number, string> = {
            1: "text-xl font-bold mb-1",
            2: "text-lg font-bold mb-1",
            3: "text-base font-bold mb-0.5",
            4: "text-sm font-bold",
            5: "text-sm font-semibold",
            6: "text-xs font-semibold",
          };
          const Tag = `h${level}` as ElementType;
          return <Tag className={headerStyles[level] ?? "text-base font-bold"}>{children}</Tag>;
        },
        List: (node, children) => {
          const Tag = node.ordered ? "ol" : "ul";
          const listClass = node.ordered
            ? "list-decimal ml-5 space-y-0.5 my-1"
            : "list-disc ml-5 space-y-0.5 my-1";
          return <Tag className={listClass}>{children}</Tag>;
        },
        ListItem: (_node, children) => <li className="leading-relaxed">{children}</li>,
        Paragraph: (_node, children) => (
          <p className="whitespace-pre-wrap leading-relaxed">{children}</p>
        ),
        CodeBlock: (node) => {
          const { lang, content } = node;
          if (!lang) {
            return (
              <code
                className={`px-1.5 py-0.5 rounded font-mono text-[0.875em] ${
                  isMe
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-pink-600 border border-slate-200"
                }`}
              >
                {content}
              </code>
            );
          }
          return (
            <div
              className={`my-1.5 overflow-hidden rounded-lg border font-mono text-xs ${
                isMe
                  ? "border-white/25 bg-black/25 text-white"
                  : "border-slate-200 bg-slate-900 text-slate-100"
              }`}
            >
              <div
                className={`px-3 py-1 text-[10px] uppercase tracking-wider ${
                  isMe ? "bg-white/10 text-white/80" : "bg-slate-800 text-slate-400"
                }`}
              >
                {lang}
              </div>
              <pre className="overflow-x-auto p-3 leading-relaxed">
                <code className="whitespace-pre-wrap break-words">{content}</code>
              </pre>
            </div>
          );
        },
        InlineCode: (node) => (
          <code
            className={`inline-block rounded px-1.5 py-0.5 font-mono text-[0.875em] ${
              isMe
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-800 border border-slate-200"
            }`}
          >
            {node.content}
          </code>
        ),
        Quote: (_node, children) => (
          <blockquote
            className={`my-1 border-l-3 pl-2.5 italic ${
              isMe ? "border-white/60 text-white/90" : "border-slate-300 text-slate-600"
            }`}
          >
            {children}
          </blockquote>
        ),
        Link: (node) => (
          <a
            target="_blank"
            rel="noopener noreferrer"
            className={`underline underline-offset-2 ${
              isMe
                ? "text-sky-100 hover:text-white"
                : "text-[#0068ff] hover:text-blue-700"
            }`}
            href={node.href?.startsWith("/") ? "about:blank" : node.href}
            title={node.href}
          >
            {node.text}
          </a>
        ),
        Bold: (_node, children) => <strong className="font-bold">{children}</strong>,
      },
    },
    converterOptions: {
      allowDangerousHtml: false,
    },
  };
}

const lightOptions = createMarkdownOptions(false);
const meOptions = createMarkdownOptions(true);

function createPlugins(isMe: boolean) {
  return [
    createPlugin<string, ReactNode>(
      "Underline",
      "inline",
      {
        match: (lexer) => lexer.startsWith("++"),
        emit: (lexer) => {
          lexer.next();
          lexer.listToken.push({ type: "Underline" });
        },
      },
      {
        execute: (parser) => {
          parser.next(1);
          return {
            type: "Underline",
            children: parser.parseInlineUntil("Underline", true),
          };
        },
      },
      {
        render: (_node, children) => (
          <span className="underline underline-offset-2">{children}</span>
        ),
      },
    ),
    createPlugin<string, ReactNode>(
      "Mention",
      "inline",
      {
        match: (lexer) => lexer.peek() === "@",
        emit: (lexer) => {
          lexer.next();
          let username = "";
          const allowedChars =
            "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_";

          while (!lexer.isEndOfFile()) {
            const char = lexer.peek();
            if (char && allowedChars.includes(char)) {
              username += char;
              lexer.next();
            } else {
              break;
            }
          }

          if (username.length > 0) {
            lexer.listToken.push({ type: "Mention", value: username });
          } else {
            lexer.listToken.push({ type: "text", value: "@" });
          }
        },
      },
      {
        execute: (parser, token) => {
          parser.next(1);
          return { type: "Mention", value: token.value };
        },
      },
      {
        render: (node) =>
          node.value ? (
            <span
              className={`font-semibold ${
                isMe ? "text-amber-200" : "text-[#0068ff]"
              }`}
            >
              @{node.value}
            </span>
          ) : null,
      },
    ),
  ];
}

const lightPlugins = createPlugins(false);
const mePlugins = createPlugins(true);

export default function MarkdownMessage({
  content,
  isMe,
}: {
  content: string;
  isMe: boolean;
}) {
  return (
    <MarkdownComponent
      content={content}
      plugin={isMe ? mePlugins : lightPlugins}
      options={isMe ? meOptions : lightOptions}
    />
  );
}
