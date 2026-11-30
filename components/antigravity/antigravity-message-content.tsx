"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  BrainCircuit,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Bot,
  Copy,
  Check,
  Code2,
  Terminal,
  Play,
  ShieldCheck,
  Eye,
  ListChecks,
} from "lucide-react";
import {
  GroundedSources,
  extractSourcesFromMarkdown,
  type GroundedSourceItem,
} from "@/components/chat/grounded-sources";

export interface AntigravityArtifactPayload {
  title: string;
  code: string;
  language: string;
}

interface AntigravityMessageContentProps {
  content: string;
  sources?: GroundedSourceItem[];
  onSelectOption?: (optionText: string) => void;
  onExecuteCommand?: (command: string) => void;
  onOpenCanvas?: (artifact: AntigravityArtifactPayload) => void;
  isEnglish?: boolean;
}

function CopyCodeButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="flex min-h-[32px] items-center gap-1 rounded-sm border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground transition hover:bg-accent"
      title="Salin kode"
    >
      {copied ? (
        <>
          <Check size={12} className="text-primary" aria-hidden="true" />
          <span className="font-semibold text-primary">Tersalin</span>
        </>
      ) : (
        <>
          <Copy size={12} aria-hidden="true" />
          <span>Salin</span>
        </>
      )}
    </button>
  );
}

export function AntigravityMessageContent({
  content,
  sources: propSources,
  onSelectOption,
  onExecuteCommand,
  onOpenCanvas,
  isEnglish = false,
}: AntigravityMessageContentProps) {
  const [thinkingExpanded, setThinkingExpanded] = useState(false);

  let thinkingContent: string | null = null;
  let cleanContent = content;

  const thinkingRegex = /<thinking>([\s\S]*?)<\/thinking>/i;
  const thinkingMatch = cleanContent.match(thinkingRegex);

  if (thinkingMatch) {
    thinkingContent = thinkingMatch[1].trim();
    cleanContent = cleanContent.replace(thinkingRegex, "").trim();
  } else {
    const bracketThinkingRegex = /\[THINKING\]([\s\S]*?)\[\/THINKING\]/i;
    const bracketMatch = cleanContent.match(bracketThinkingRegex);
    if (bracketMatch) {
      thinkingContent = bracketMatch[1].trim();
      cleanContent = cleanContent.replace(bracketThinkingRegex, "").trim();
    }
  }

  let subagents: string[] = [];
  const subagentRegex = /\[SUBAGENTS?:\s*([^\]]+)\]/i;
  const subagentMatch = cleanContent.match(subagentRegex);

  if (subagentMatch) {
    subagents = subagentMatch[1]
      .split(/[,|]/)
      .map((s) => s.trim())
      .filter(Boolean);
    cleanContent = cleanContent.replace(subagentRegex, "").trim();
  }

  const options: string[] = [];
  const optionRegex = /\[OPTION:\s*([^\]]+)\]/gi;
  let optMatch: RegExpExecArray | null;

  while ((optMatch = optionRegex.exec(cleanContent)) !== null) {
    if (optMatch[1]) {
      options.push(optMatch[1].trim());
    }
  }

  if (options.length > 0) {
    cleanContent = cleanContent.replace(optionRegex, "").trim();
  }

  const actionCommands: string[] = [];
  const actionRegex = /\[ACTION_COMMAND:\s*([^\]]+)\]/gi;
  let actionMatch: RegExpExecArray | null;

  while ((actionMatch = actionRegex.exec(cleanContent)) !== null) {
    if (actionMatch[1]) {
      actionCommands.push(actionMatch[1].trim());
    }
  }

  if (actionCommands.length > 0) {
    cleanContent = cleanContent.replace(actionRegex, "").trim();
  }

  const { cleanText: textWithoutRawSources, sources: extractedSources } =
    extractSourcesFromMarkdown(cleanContent);
  const allSources: GroundedSourceItem[] = [
    ...(propSources || []),
    ...extractedSources,
  ];

  cleanContent = textWithoutRawSources;

  const formatAlerts = (text: string) => {
    return text
      .replace(/>\s*\[!NOTE\]\s*(.*)/gi, "> **Catatan:** $1")
      .replace(/>\s*\[!TIP\]\s*(.*)/gi, "> **Tips:** $1")
      .replace(/>\s*\[!IMPORTANT\]\s*(.*)/gi, "> **Penting:** $1")
      .replace(/>\s*\[!WARNING\]\s*(.*)/gi, "> **Peringatan:** $1")
      .replace(/>\s*\[!CAUTION\]\s*(.*)/gi, "> **Perhatian:** $1");
  };

  const processedContent = formatAlerts(cleanContent);

  const isPreviewableLanguage = (lang: string, code: string) => {
    const l = lang.toLowerCase();
    if (["html", "jsx", "tsx", "svg", "tailwind", "react"].includes(l)) return true;
    if (["javascript", "js", "typescript", "ts"].includes(l)) {
      return (
        code.includes("<") &&
        code.includes(">") &&
        (code.includes("return") || code.includes("document.") || code.includes("React"))
      );
    }
    return false;
  };

  return (
    <div className="space-y-3.5">
      {subagents.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-secondary px-3.5 py-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <Bot size={14} className="text-primary" aria-hidden="true" />
            <span>Subagen:</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {subagents.map((agent, i) => (
              <span
                key={i}
                className="inline-flex items-center rounded-sm border border-border bg-card px-2 py-0.5 text-xs font-medium text-foreground"
              >
                {agent}
              </span>
            ))}
          </div>
        </div>
      )}

      {thinkingContent && (
        <div className="overflow-hidden rounded-md border border-border bg-secondary">
          <button
            type="button"
            onClick={() => setThinkingExpanded((prev) => !prev)}
            className="flex min-h-[44px] w-full items-center justify-between px-3.5 py-2 text-left text-xs font-semibold text-foreground transition hover:bg-accent"
          >
            <div className="flex items-center gap-2">
              <BrainCircuit size={15} className="text-primary" aria-hidden="true" />
              <span>
                {isEnglish
                  ? "Reasoning Process"
                  : "Proses Penalaran"}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <span>
                {thinkingExpanded
                  ? isEnglish
                    ? "Hide"
                    : "Tutup"
                  : isEnglish
                  ? "Show details"
                  : "Lihat detail"}
              </span>
              {thinkingExpanded ? (
                <ChevronUp size={14} aria-hidden="true" />
              ) : (
                <ChevronDown size={14} aria-hidden="true" />
              )}
            </div>
          </button>

          {thinkingExpanded && (
            <div className="border-t border-border bg-card p-3.5 font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
              {thinkingContent}
            </div>
          )}
        </div>
      )}

      <div className="prose dark:prose-invert max-w-none text-sm leading-7 text-foreground break-words [&>p]:mb-3 [&>ul]:list-disc [&>ul]:pl-5 [&>ol]:list-decimal [&>ol]:pl-5 [&>h1]:text-lg [&>h2]:text-base [&>h3]:text-sm [&>h1]:font-bold [&>h2]:font-bold [&>h3]:font-semibold [&>h1]:mt-4 [&>h2]:mt-3 [&>h3]:mt-2">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ ...props }) => (
              <a
                {...props}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
              />
            ),
            blockquote: ({ children, ...props }) => (
              <blockquote
                className="my-3 border-l-2 border-primary bg-secondary py-1.5 px-3.5 text-foreground not-italic"
                {...props}
              >
                {children}
              </blockquote>
            ),
            pre: ({ children }) => (
              <div className="not-prose my-3 overflow-hidden rounded-md border border-border bg-secondary">
                {children}
              </div>
            ),
            code: ({ className, children, ...props }) => {
              const match = /language-(\w+)/.exec(className || "");
              const isInline = !match && !String(children).includes("\n");

              if (isInline) {
                return (
                  <code
                    className="rounded-sm border border-border bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground"
                    {...props}
                  >
                    {children}
                  </code>
                );
              }

              const lang = match ? match[1] : "code";
              const codeText = String(children).replace(/\n$/, "");
              const canPreview = isPreviewableLanguage(lang, codeText);

              return (
                <div>
                  <div className="flex items-center justify-between border-b border-border bg-card px-4 py-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5 font-mono font-semibold uppercase tracking-wider text-foreground">
                      <Code2 size={13} aria-hidden="true" />
                      <span>{lang}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {canPreview && onOpenCanvas && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenCanvas({
                              title: `${lang.toUpperCase()} Canvas Preview`,
                              code: codeText,
                              language: lang,
                            })
                          }
                          className="flex min-h-[32px] items-center gap-1 rounded-sm bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                          title={
                            isEnglish
                              ? "Open interactive preview"
                              : "Buka pratinjau langsung di Canvas"
                          }
                        >
                          <Eye size={12} aria-hidden="true" />
                          <span>
                            {isEnglish ? "Live Canvas" : "Buka Canvas"}
                          </span>
                        </button>
                      )}

                      <CopyCodeButton text={codeText} />
                    </div>
                  </div>
                  <pre className="overflow-x-auto bg-background p-4 font-mono text-xs leading-relaxed text-foreground">
                    <code>{children}</code>
                  </pre>
                </div>
              );
            },
          }}
        >
          {processedContent}
        </ReactMarkdown>
      </div>

      {allSources.length > 0 && (
        <GroundedSources sources={allSources} isEnglish={isEnglish} />
      )}

      {actionCommands.length > 0 && (
        <div className="mt-3 space-y-2.5 rounded-md border border-border bg-secondary p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <ShieldCheck size={16} className="text-primary" aria-hidden="true" />
              <span>
                {isEnglish
                  ? "System Action Approval"
                  : "Persetujuan Eksekusi Perintah"}
              </span>
            </div>
            <span className="rounded-sm border border-border bg-card px-2 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
              Sandbox
            </span>
          </div>

          <div className="space-y-2">
            {actionCommands.map((cmd, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-2 rounded-md border border-border bg-card p-2.5 font-mono text-xs sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-2 truncate text-foreground">
                  <Terminal size={13} className="shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">{cmd}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onExecuteCommand && onExecuteCommand(cmd)}
                  className="flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-sm bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                >
                  <Play size={11} fill="currentColor" aria-hidden="true" />
                  <span>
                    {isEnglish ? "Run" : "Jalankan"}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {options.length > 0 && (
        <div className="mt-3 rounded-md border border-border bg-secondary p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <ListChecks size={14} className="text-primary" aria-hidden="true" />
            <span>
              {isEnglish
                ? "Select an option to continue:"
                : "Pilih langkah lanjutan:"}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectOption && onSelectOption(opt)}
                className="flex min-h-[40px] items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-primary"
              >
                <CheckCircle2 size={13} className="text-primary" aria-hidden="true" />
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
