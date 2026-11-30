"use client";

import React, { useState, useEffect } from "react";
import {
  Minus,
  Square,
  X,
  Download,
  FolderOpen,
  Search,
  Terminal,
  Settings,
  HelpCircle,
  FileCode2,
  Code2,
  Check,
  Play,
  RotateCw,
  Cpu,
} from "lucide-react";

interface AntigravityTitlebarProps {
  workspaceName?: string;
  onOpenCommandPalette?: () => void;
  onToggleTerminal?: () => void;
  onToggleExplorer?: () => void;
  onNewFile?: () => void;
  onRefreshWorkspace?: () => void;
}

export function AntigravityTitlebar({
  workspaceName = "dna-workspace",
  onOpenCommandPalette,
  onToggleTerminal,
  onToggleExplorer,
  onNewFile,
  onRefreshWorkspace,
}: AntigravityTitlebarProps) {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [isPwaInstallable, setIsPwaInstallable] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsPwaInstallable(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setIsPwaInstallable(false);
      }
      setDeferredPrompt(null);
    } else {
      // Petunjuk manual instalasi PWA
      alert(
        "Untuk menginstall DNA AI sebagai aplikasi desktop:\n1. Klik ikon Install di URL bar browser Anda (Chrome/Edge/Brave)\n2. Atau klik menu titik tiga browser -> Simpan & Bagikan -> Install DNA AI sebagai Aplikasi."
      );
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  return (
    <header className="flex h-11 w-full items-center justify-between border-b border-border bg-sidebar px-2 text-xs select-none z-50 shrink-0 text-foreground">
      {/* LEFT: DNA AI BRANDING & MENU BAR */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-md hover:bg-accent transition cursor-pointer">
          <div className="flex h-5 w-5 items-center justify-center rounded-md border border-border bg-card">
            <Terminal className="h-3 w-3 text-primary" />
          </div>
          <span className="font-bold tracking-tight text-foreground flex items-center gap-1">
            DNA AI
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-foreground border border-border font-mono">
              Antigravity 2.0
            </span>
          </span>
        </div>

        {/* Dropdown Menus */}
        <div className="relative flex items-center gap-0.5 text-muted-foreground">
          {/* File Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setActiveMenu(activeMenu === "file" ? null : "file")}
              className={`px-2 py-1 rounded hover:bg-accent hover:text-foreground transition ${
                activeMenu === "file" ? "bg-accent text-foreground" : ""
              }`}
            >
              File
            </button>
            {activeMenu === "file" && (
              <div
                className="absolute left-0 top-full mt-1 w-48 rounded-lg border border-border bg-card p-1 shadow-xl z-50 text-foreground"
                onMouseLeave={() => setActiveMenu(null)}
              >
                <button
                  type="button"
                  onClick={() => {
                    onNewFile?.();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-2.5 py-1.5 rounded hover:bg-primary hover:text-primary-foreground text-left transition"
                >
                  <span>New File...</span>
                  <span className="text-[10px] text-muted-foreground">Ctrl+N</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRefreshWorkspace?.();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-2.5 py-1.5 rounded hover:bg-primary hover:text-primary-foreground text-left transition"
                >
                  <span>Refresh Workspace</span>
                  <span className="text-[10px] text-muted-foreground">Ctrl+R</span>
                </button>
                <div className="my-1 border-t border-border" />
                <button
                  type="button"
                  onClick={() => {
                    handleInstallClick();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-2.5 py-1.5 rounded hover:bg-primary hover:text-primary-foreground text-left transition"
                >
                  <Download size={13} />
                  <span>Install Desktop App</span>
                </button>
              </div>
            )}
          </div>

          {/* Edit Menu */}
          <button
            type="button"
            onClick={() => onOpenCommandPalette?.()}
            className="px-2 py-1 rounded hover:bg-accent hover:text-foreground transition"
          >
            Edit
          </button>

          {/* View Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setActiveMenu(activeMenu === "view" ? null : "view")}
              className={`px-2 py-1 rounded hover:bg-accent hover:text-foreground transition ${
                activeMenu === "view" ? "bg-accent text-foreground" : ""
              }`}
            >
              View
            </button>
            {activeMenu === "view" && (
              <div
                className="absolute left-0 top-full mt-1 w-48 rounded-lg border border-border bg-card p-1 shadow-xl z-50 text-foreground"
                onMouseLeave={() => setActiveMenu(null)}
              >
                <button
                  type="button"
                  onClick={() => {
                    onToggleExplorer?.();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-2.5 py-1.5 rounded hover:bg-primary hover:text-primary-foreground text-left transition"
                >
                  <span>Toggle Explorer</span>
                  <span className="text-[10px] text-muted-foreground">Ctrl+B</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleTerminal?.();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-2.5 py-1.5 rounded hover:bg-primary hover:text-primary-foreground text-left transition"
                >
                  <span>Toggle Terminal</span>
                  <span className="text-[10px] text-muted-foreground">Ctrl+`</span>
                </button>
                <div className="my-1 border-t border-border" />
                <button
                  type="button"
                  onClick={() => {
                    toggleFullscreen();
                    setActiveMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-2.5 py-1.5 rounded hover:bg-primary hover:text-primary-foreground text-left transition"
                >
                  <span>Toggle Fullscreen</span>
                  <span className="text-[10px] text-muted-foreground">F11</span>
                </button>
              </div>
            )}
          </div>

          {/* Terminal Menu */}
          <button
            type="button"
            onClick={() => onToggleTerminal?.()}
            className="px-2 py-1 rounded hover:bg-accent hover:text-foreground transition"
          >
            Terminal
          </button>

          {/* Help Menu */}
          <button
            type="button"
            onClick={() => alert("DNA AI Antigravity 2.0\nVersi Desktop IDE otonom dengan subagent multi-kolaborasi, security gate terverifikasi, dan workspace terisolasi.")}
            className="px-2 py-1 rounded hover:bg-accent hover:text-foreground transition"
          >
            Help
          </button>
        </div>
      </div>

      {/* CENTER: SEARCH / COMMAND PALETTE PILL */}
      <div className="flex-1 max-w-lg mx-4">
        <button
          type="button"
          onClick={() => onOpenCommandPalette?.()}
          className="flex w-full items-center justify-between rounded-lg border border-border bg-background hover:border-primary px-3 py-1 text-muted-foreground transition group"
        >
          <div className="flex items-center gap-2 truncate">
            <Search size={13} className="text-muted-foreground group-hover:text-primary transition" />
            <span className="truncate text-[11px] text-foreground font-mono">
              {workspaceName} <span className="text-muted-foreground">/ Cari simbol, file, atau perintah (/plan, /goal)</span>
            </span>
          </div>
          <span className="rounded bg-secondary border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground font-mono shrink-0">
            Ctrl+P
          </span>
        </button>
      </div>

      {/* RIGHT: DESKTOP APP INSTALL, WORKSPACE BADGE & WINDOW CONTROLS */}
      <div className="flex items-center gap-2">
        {/* Desktop App Install Pill */}
        <button
          type="button"
          onClick={handleInstallClick}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-secondary hover:bg-accent px-2.5 py-1 text-[11px] font-semibold text-foreground transition"
          title="Install DNA AI sebagai aplikasi desktop mandiri"
        >
          <Download size={12} className="text-primary" />
          <span>Install Desktop App</span>
        </button>

        {/* Workspace Connection Indicator */}
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-600/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span>Writable Sandbox</span>
        </div>

        {/* Window Controls */}
        <div className="flex items-center ml-1 border-l border-border pl-2">
          <button
            type="button"
            onClick={() => {}}
            aria-label="Minimize"
            className="flex h-7 w-7 items-center justify-center rounded hover:bg-accent text-muted-foreground hover:text-foreground transition"
            title="Minimize"
          >
            <Minus size={13} />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Maximize"
            className="flex h-7 w-7 items-center justify-center rounded hover:bg-accent text-muted-foreground hover:text-foreground transition"
            title="Maximize"
          >
            <Square size={11} />
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirm("Tutup sesi DNA AI Desktop?")) {
                window.close();
              }
            }}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded hover:bg-red-600 text-muted-foreground hover:text-white transition"
            title="Close"
          >
            <X size={13} />
          </button>
        </div>
      </div>
    </header>
  );
}
