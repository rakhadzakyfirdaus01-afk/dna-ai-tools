"use client";

import React from "react";
import { Globe, ExternalLink, ShieldCheck } from "lucide-react";

export interface GroundedSourceItem {
  title: string;
  url: string;
  domain?: string;
}

interface GroundedSourcesProps {
  sources: GroundedSourceItem[];
  isEnglish?: boolean;
}

function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return "web";
  }
}

export function extractSourcesFromMarkdown(content: string): {
  cleanText: string;
  sources: GroundedSourceItem[];
} {
  const sources: GroundedSourceItem[] = [];
  const lines = content.split("\n");
  const filteredLines: string[] = [];

  let inSourceSection = false;

  for (const line of lines) {
    if (
      line.includes("Sumber Web Terkini:") ||
      line.includes("Sources & References:")
    ) {
      inSourceSection = true;
      continue;
    }

    if (inSourceSection) {
      const match = line.match(/^\s*[-*]\s*\[(.*?)\]\((https?:\/\/[^\s)]+)\)/i);
      if (match) {
        sources.push({
          title: match[1].trim(),
          url: match[2].trim(),
          domain: extractDomain(match[2].trim()),
        });
        continue;
      }
      if (line.trim().startsWith("---")) {
        continue;
      }
    }

    filteredLines.push(line);
  }

  return {
    cleanText: filteredLines.join("\n").trim(),
    sources,
  };
}

export function GroundedSources({
  sources,
  isEnglish = false,
}: GroundedSourcesProps) {
  if (!sources || sources.length === 0) return null;

  const seenUrls = new Set<string>();
  const uniqueSources: GroundedSourceItem[] = [];

  for (const item of sources) {
    if (!item.url || seenUrls.has(item.url)) continue;
    seenUrls.add(item.url);
    uniqueSources.push({
      ...item,
      domain: item.domain || extractDomain(item.url),
    });
  }

  if (uniqueSources.length === 0) return null;

  return (
    <div className="mt-3.5 space-y-2.5 rounded-lg border border-border bg-secondary p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <Globe size={14} className="text-primary" aria-hidden="true" />
          <span>
            {isEnglish
              ? `Web Sources (${uniqueSources.length})`
              : `Sumber Web (${uniqueSources.length})`}
          </span>
        </div>
        <div className="inline-flex items-center gap-1 rounded-sm border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          <ShieldCheck size={12} className="text-primary" aria-hidden="true" />
          <span>{isEnglish ? "Web Grounding" : "Referensi Web"}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {uniqueSources.map((source, idx) => {
          const domain = source.domain || extractDomain(source.url);
          const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
            domain
          )}&sz=32`;

          return (
            <a
              key={idx}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-2.5 rounded-md border border-border bg-card p-2.5 transition hover:border-primary"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border border-border bg-secondary p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={faviconUrl}
                  alt={domain}
                  className="h-4 w-4 rounded-sm object-contain"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = "none";
                  }}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-mono text-[11px] font-medium text-primary">
                    {domain}
                  </span>
                  <ExternalLink
                    size={12}
                    aria-hidden="true"
                    className="shrink-0 text-muted-foreground group-hover:text-foreground"
                  />
                </div>
                <p className="mt-0.5 line-clamp-2 text-xs font-medium leading-snug text-card-foreground">
                  {source.title || domain}
                </p>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
