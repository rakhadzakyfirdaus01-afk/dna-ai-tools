"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  X,
  RotateCw,
  Copy,
  Check,
  Download,
  Maximize2,
  Minimize2,
  Code2,
  Eye,
  Monitor,
  Tablet,
  Smartphone,
} from "lucide-react";

export interface CanvasArtifact {
  id?: string;
  title: string;
  code: string;
  language: string;
}

interface ChatCanvasProps {
  isOpen: boolean;
  onClose: () => void;
  artifact: CanvasArtifact | null;
  onUpdateCode?: (code: string) => void;
  isEnglish?: boolean;
}

type DeviceMode = "desktop" | "tablet" | "mobile";

export function ChatCanvas({
  isOpen,
  onClose,
  artifact,
  onUpdateCode,
  isEnglish = false,
}: ChatCanvasProps) {
  const [activeTab, setActiveTab] = useState<"preview" | "code">("preview");
  const [deviceMode, setDeviceMode] = useState<DeviceMode>("desktop");
  const [isMaximized, setIsMaximized] = useState(false);
  const [copied, setCopied] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Reset tab to preview when artifact changes
  useEffect(() => {
    if (artifact) {
      setActiveTab("preview");
      setIframeKey((prev) => prev + 1);
    }
  }, [artifact?.code]);

  if (!isOpen || !artifact) return null;

  const { title, code, language } = artifact;
  const isReactOrJsx =
    language.toLowerCase().includes("react") ||
    language.toLowerCase().includes("jsx") ||
    language.toLowerCase().includes("tsx") ||
    code.includes("import React") ||
    code.includes("export default function") ||
    code.includes("const [") ||
    code.includes("return (");

  const isSvg =
    language.toLowerCase() === "svg" ||
    (code.trim().startsWith("<svg") && code.trim().endsWith("</svg>"));

  // Build the live sandboxed HTML srcDoc
  const previewHtml = useMemo(() => {
    if (isSvg) {
      return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #141413;
      padding: 24px;
    }
    svg {
      max-width: 100%;
      max-height: 80vh;
      filter: drop-shadow(0 10px 25px rgba(0,0,0,0.5));
    }
  </style>
</head>
<body>
  ${code}
</body>
</html>`;
    }

    if (isReactOrJsx) {
      // Clean export/import statements for standalone in-browser Babel execution
      const cleanReactCode = code
        .replace(/import\s+.*?from\s+['"].*?['"];?/g, "")
        .replace(/export\s+default\s+function\s+(\w+)/g, "function $1")
        .replace(/export\s+default\s+(\w+);?/g, "const __RootComponent = $1;")
        .replace(/export\s+/g, "");

      // Extract component name or default
      const funcMatch = cleanReactCode.match(/function\s+([A-Z]\w*)/);
      const rootComponentName = funcMatch ? funcMatch[1] : "__RootComponent";

      return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title || "Live Canvas Preview"}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <style>
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      background-color: #ffffff;
      color: #161614;
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="text/babel">
    try {
      const { useState, useEffect, useRef, useMemo, useCallback } = React;
      ${cleanReactCode}

      const Target = typeof ${rootComponentName} !== "undefined" ? ${rootComponentName} : (typeof App !== "undefined" ? App : null);
      if (Target) {
        ReactDOM.createRoot(document.getElementById('root')).render(<Target />);
      } else {
        document.getElementById('root').innerHTML = '<div style="padding: 20px; color: red;">Error: No React root component found.</div>';
      }
    } catch (err) {
      document.getElementById('root').innerHTML = '<div style="padding: 24px; color: #dc2626; font-family: monospace;"><b>Runtime Error:</b><br>' + err.message + '</div>';
    }
  </script>
</body>
</html>`;
    }

    // Standard HTML with Tailwind & CSS/JS
    let fullHtml = code;
    if (!code.includes("<html") && !code.includes("<body")) {
      fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title || "Canvas Preview"}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body {
      margin: 0;
      padding: 16px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
  </style>
</head>
<body>
  ${code}
</body>
</html>`;
    } else if (!code.includes("cdn.tailwindcss.com")) {
      // Inject Tailwind into head if not present
      fullHtml = fullHtml.replace(
        /<head>/i,
        `<head><script src="https://cdn.tailwindcss.com"></script>`
      );
    }

    return fullHtml;
  }, [code, isReactOrJsx, isSvg, title]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleDownload = () => {
    const ext = isReactOrJsx ? "tsx" : isSvg ? "svg" : "html";
    const mime = isSvg ? "image/svg+xml" : "text/plain";
    const blob = new Blob([code], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "canvas-artifact").replace(/[^a-zA-Z0-9_-]/g, "_")}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Device width constraints for preview simulator
  const deviceWidthClass = {
    desktop: "w-full",
    tablet: "w-[768px] max-w-full shadow-2xl rounded-xl border border-zinc-700/80 my-4",
    mobile: "w-[375px] max-w-full shadow-2xl rounded-2xl border border-zinc-700/80 my-4",
  }[deviceMode];

  return (
    <div
      className={`fixed inset-y-0 right-0 z-50 flex flex-col border-l border-border bg-card shadow-2xl transition-all duration-200 lg:relative lg:z-10 ${
        isMaximized
          ? "w-full lg:w-[85vw]"
          : "w-full sm:w-[540px] xl:w-[680px]"
      } h-full overflow-hidden`}
    >
      {/* Header Toolbar */}
      <div className="flex items-center justify-between border-b border-border bg-secondary px-4 py-2.5 text-foreground">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-card text-primary">
            <Code2 size={15} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 truncate text-xs font-semibold text-foreground">
              <span>{title || (isEnglish ? "Canvas Artifact" : "Live Canvas")}</span>
              <span className="rounded-sm border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                {language || "HTML"}
              </span>
            </h3>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1">
          {activeTab === "preview" && (
            <button
              type="button"
              onClick={() => setIframeKey((k) => k + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
              title={isEnglish ? "Reload Preview" : "Muat Ulang Preview"}
            >
              <RotateCw size={15} />
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="flex h-9 items-center gap-1 rounded-sm px-2.5 text-xs text-foreground transition hover:bg-accent"
            title={isEnglish ? "Copy Code" : "Salin Kode"}
          >
            {copied ? (
              <>
                <Check size={13} className="text-primary" />
                <span className="text-[11px] font-semibold text-primary">
                  {isEnglish ? "Copied" : "Tersalin"}
                </span>
              </>
            ) : (
              <>
                <Copy size={13} />
                <span className="hidden text-[11px] sm:inline">
                  {isEnglish ? "Copy" : "Salin"}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="flex h-9 w-9 items-center justify-center rounded-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
            title={isEnglish ? "Download file" : "Unduh File"}
          >
            <Download size={15} />
          </button>

          <button
            type="button"
            onClick={() => setIsMaximized((prev) => !prev)}
            className="hidden h-9 w-9 items-center justify-center rounded-sm text-muted-foreground transition hover:bg-accent hover:text-foreground sm:inline-flex"
            title={isMaximized ? (isEnglish ? "Restore" : "Kecilkan") : (isEnglish ? "Maximize" : "Perbesar")}
          >
            {isMaximized ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="ml-1 flex h-9 w-9 items-center justify-center rounded-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
            title={isEnglish ? "Close Canvas" : "Tutup Canvas"}
            aria-label={isEnglish ? "Close Canvas" : "Tutup Canvas"}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Sub-Header */}
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-2 text-xs">
        <div className="flex items-center gap-1 rounded-sm border border-border bg-secondary p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab("preview")}
            className={`flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === "preview"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Eye size={13} />
            <span>{isEnglish ? "Preview" : "Pratinjau Live"}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("code")}
            className={`flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === "code"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Code2 size={13} />
            <span>{isEnglish ? "Code" : "Kode"}</span>
          </button>
        </div>

        {activeTab === "preview" && (
          <div className="flex items-center gap-1 text-muted-foreground">
            <button
              type="button"
              onClick={() => setDeviceMode("desktop")}
              className={`rounded-sm p-1.5 transition hover:bg-accent ${
                deviceMode === "desktop" ? "bg-secondary text-primary" : ""
              }`}
              title="Desktop View"
            >
              <Monitor size={15} />
            </button>
            <button
              type="button"
              onClick={() => setDeviceMode("tablet")}
              className={`rounded-sm p-1.5 transition hover:bg-accent ${
                deviceMode === "tablet" ? "bg-secondary text-primary" : ""
              }`}
              title="Tablet View (768px)"
            >
              <Tablet size={15} />
            </button>
            <button
              type="button"
              onClick={() => setDeviceMode("mobile")}
              className={`rounded-sm p-1.5 transition hover:bg-accent ${
                deviceMode === "mobile" ? "bg-secondary text-primary" : ""
              }`}
              title="Mobile View (375px)"
            >
              <Smartphone size={15} />
            </button>
          </div>
        )}
      </div>

      {/* Canvas Content Body */}
      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden bg-background">
        {activeTab === "preview" ? (
          <div className="flex h-full w-full items-center justify-center overflow-auto bg-secondary p-0 sm:p-2">
            <iframe
              key={iframeKey}
              ref={iframeRef}
              srcDoc={previewHtml}
              title={title || "Artifact Preview"}
              sandbox="allow-scripts allow-modals allow-forms allow-same-origin"
              className={`h-full bg-white transition-all duration-200 ${deviceWidthClass}`}
            />
          </div>
        ) : (
          <div className="h-full w-full overflow-auto bg-background p-4 font-mono text-xs leading-relaxed text-foreground">
            <pre className="whitespace-pre-wrap break-all">
              <code>{code}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
