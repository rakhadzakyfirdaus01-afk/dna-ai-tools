"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Folder,
  MessageSquare,
  Search,
  GitBranch,
  Terminal as TerminalIcon,
  Settings,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  X,
  Play,
  RotateCw,
  Cpu,
  Layers,
  Wand2,
  BookOpen,
  PanelBottom,
  PanelBottomClose,
} from "lucide-react";
import { AntigravityTitlebar } from "./antigravity-titlebar";
import { AntigravityExplorer } from "./antigravity-explorer";
import { AntigravityEditor, type EditorTab } from "./antigravity-editor";

interface AntigravityIdeLayoutProps {
  children?: React.ReactNode; // Right agent chat pane or custom child
  sessionSidebar?: React.ReactNode; // Sessions / chat history sidebar
  workspaceName?: string;
  onRunTerminalCommand?: (cmd: string) => void;
}

export function AntigravityIdeLayout({
  children,
  sessionSidebar,
  workspaceName = "dna-workspace",
  onRunTerminalCommand,
}: AntigravityIdeLayoutProps) {
  // Navigation & View Modes
  const [activeActivity, setActiveActivity] = useState<"explorer" | "agent" | "search" | "git" | "skills">("agent");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Editor Tabs State
  const [tabs, setTabs] = useState<EditorTab[]>([
    {
      id: "readme",
      title: "README.md",
      filePath: "README.md",
      type: "artifact",
      content: `# DNA AI - Antigravity 2.0 Autonomous IDE

Selamat datang di **DNA AI Antigravity Platform**, lingkungan pengembangan otonom bertenaga Gemini, Antigravity Orchestrator, dan Sandbox Terisolasi.

### Kemampuan Utama:
- **Autonomous Multi-Agent DAG**: Koordinasi agen spesialis (*Architect*, *Coder*, *QA Debugger*, *Security*, *Browser*).
- **Interactive Sandbox Terminal**: Lingkungan shell terisolasi dan aman untuk pengujian kode dan pembuatan file.
- **Codebase Intelligence**: Navigasi simbol, pencarian regex, dan modifikasi kode presisi (*patch_file*).
- **Security Gate Protection**: Proteksi otomatis dari *path traversal*, kebocoran kredensial, dan perintah berbahaya sistem.
- **Desktop Application Experience**: Tampilan dan performa desktop standalone mirip Microsoft Word atau VS Code.

> [!TIP]
> Gunakan shortcut slash commands seperti \`/plan\`, \`/goal\`, atau \`/boost\` di jendela Agent di sebelah kanan untuk memulai pekerjaan otonom!
`,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("readme");

  // Terminal State in Bottom Drawer
  const [terminalLogs, setTerminalLogs] = useState<Array<{ id: string; command: string; stdout: string; stderr: string; exitCode: number }>>([
    {
      id: "init-1",
      command: "node -v",
      stdout: "v20.19.1",
      stderr: "",
      exitCode: 0,
    },
    {
      id: "init-2",
      command: "git status -s",
      stdout: "## main...origin/main\nAntigravity Agentic Sandbox: Connected and clean.",
      stderr: "",
      exitCode: 0,
    },
  ]);
  const [terminalInput, setTerminalInput] = useState("");
  const [terminalRunning, setTerminalRunning] = useState(false);
  const [terminalActiveTab, setTerminalActiveTab] = useState<"terminal" | "output" | "problems">("terminal");
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Open file in Editor
  const handleOpenFile = async (filePath: string) => {
    // Cek apakah tab sudah terbuka
    const existing = tabs.find((t) => t.filePath === filePath);
    if (existing) {
      setActiveTabId(existing.id);
      return;
    }

    try {
      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "read", filePath }),
      });
      const data = await res.json();
      if (data.success) {
        const newTab: EditorTab = {
          id: `file-${Date.now()}`,
          title: filePath.split("/").pop() || filePath,
          filePath,
          content: data.content || "",
          type: "code",
        };
        setTabs((prev) => [...prev, newTab]);
        setActiveTabId(newTab.id);
      }
    } catch (err) {
      console.error("Gagal membuka file:", err);
    }
  };

  const handleCloseTab = (tabId: string) => {
    setTabs((prev) => {
      const next = prev.filter((t) => t.id !== tabId);
      if (activeTabId === tabId && next.length > 0) {
        setActiveTabId(next[next.length - 1].id);
      }
      return next;
    });
  };

  const handleUpdateContent = (tabId: string, content: string) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === tabId ? { ...t, content, isDirty: true } : t))
    );
  };

  const handleSaveFile = async (tabId: string): Promise<boolean> => {
    const tab = tabs.find((t) => t.id === tabId);
    if (!tab || !tab.filePath) return false;

    try {
      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "write",
          filePath: tab.filePath,
          content: tab.content,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTabs((prev) =>
          prev.map((t) => (t.id === tabId ? { ...t, isDirty: false } : t))
        );
        setRefreshTrigger((n) => n + 1);
        return true;
      }
    } catch {}
    return false;
  };

  // Run Terminal Command in Bottom Drawer
  const handleExecuteTerminal = async (customCmd?: string) => {
    const cmd = (customCmd || terminalInput).trim();
    if (!cmd) return;

    setTerminalRunning(true);
    if (!customCmd) setTerminalInput("");

    try {
      const res = await fetch("/api/terminal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: cmd }),
      });
      const data = await res.json();

      setTerminalLogs((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          command: cmd,
          stdout: data.stdout || "",
          stderr: data.stderr || (data.error ? data.error : ""),
          exitCode: data.exitCode ?? (res.ok ? 0 : 1),
        },
      ]);

      // Refresh file explorer jika ada berkas yang mungkin baru dibuat/diubah
      setRefreshTrigger((n) => n + 1);

      if (onRunTerminalCommand) {
        onRunTerminalCommand(cmd);
      }
    } catch (err: any) {
      setTerminalLogs((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          command: cmd,
          stdout: "",
          stderr: err.message || "Gagal menghubungi sandbox terminal",
          exitCode: 1,
        },
      ]);
    } finally {
      setTerminalRunning(false);
      setTimeout(() => {
        terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 50);
    }
  };

  // Listen to global Antigravity events (e.g. from Agent Chat or Tools)
  useEffect(() => {
    const handleRunTerminalEvent = (e: any) => {
      const cmd = e.detail?.command;
      if (cmd) {
        setIsTerminalOpen(true);
        handleExecuteTerminal(cmd);
      }
    };

    const handleOpenArtifactEvent = (e: any) => {
      const art = e.detail;
      if (art) {
        const id = art.id || `artifact-${Date.now()}`;
        const existing = tabs.find(
          (t) => t.id === id || (art.filePath && t.filePath === art.filePath)
        );
        if (existing) {
          setActiveTabId(existing.id);
        } else {
          const newTab: EditorTab = {
            id,
            title: art.title || "Artifact",
            content: art.content || "",
            type: art.type || "artifact",
            filePath: art.filePath,
          };
          setTabs((prev) => [...prev, newTab]);
          setActiveTabId(id);
        }
      }
    };

    const handleToggleTerminalEvent = () => {
      setIsTerminalOpen((v) => !v);
    };

    window.addEventListener("antigravity:run-terminal", handleRunTerminalEvent);
    window.addEventListener("antigravity:open-artifact", handleOpenArtifactEvent);
    window.addEventListener("antigravity:toggle-terminal", handleToggleTerminalEvent);

    return () => {
      window.removeEventListener("antigravity:run-terminal", handleRunTerminalEvent);
      window.removeEventListener("antigravity:open-artifact", handleOpenArtifactEvent);
      window.removeEventListener("antigravity:toggle-terminal", handleToggleTerminalEvent);
    };
  }, [tabs]);

  return (
    <div className="flex h-screen w-screen flex-col bg-background text-foreground overflow-hidden font-sans select-none">
      {/* 1. TOP WINDOW TITLEBAR (Desktop App Frame) */}
      <AntigravityTitlebar
        workspaceName={workspaceName}
        onToggleTerminal={() => setIsTerminalOpen((v) => !v)}
        onToggleExplorer={() => setIsSidebarOpen((v) => !v)}
        onNewFile={() => {
          setIsSidebarOpen(true);
          setActiveActivity("explorer");
        }}
        onRefreshWorkspace={() => setRefreshTrigger((n) => n + 1)}
      />

      {/* 2. MAIN WORKSPACE BODY */}
      <div className="flex flex-1 min-h-0 min-w-0 overflow-hidden">
        {/* ========================================================
            ACTIVITY BAR (Left vertical dock - 48px)
        ======================================================== */}
        <aside className="flex flex-col items-center justify-between w-12 border-r border-border bg-sidebar py-2 shrink-0 z-20">
          <div className="flex flex-col items-center gap-2">
            {/* Explorer Icon */}
            <button
              type="button"
              onClick={() => {
                if (activeActivity === "explorer" && isSidebarOpen) {
                  setIsSidebarOpen(false);
                } else {
                  setActiveActivity("explorer");
                  setIsSidebarOpen(true);
                }
              }}
              aria-label="Explorer"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                activeActivity === "explorer" && isSidebarOpen
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
              title="Explorer (Files & Workspace)"
            >
              <Folder size={18} />
            </button>

            {/* Agent Chat Icon */}
            <button
              type="button"
              onClick={() => {
                if (activeActivity === "agent" && isSidebarOpen) {
                  setIsSidebarOpen(false);
                } else {
                  setActiveActivity("agent");
                  setIsSidebarOpen(true);
                }
              }}
              aria-label="Antigravity Agent"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                activeActivity === "agent" && isSidebarOpen
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
              title="Antigravity Agent (Chat & Task History)"
            >
              <MessageSquare size={18} />
            </button>

            {/* Search Icon */}
            <button
              type="button"
              onClick={() => {
                if (activeActivity === "search" && isSidebarOpen) {
                  setIsSidebarOpen(false);
                } else {
                  setActiveActivity("search");
                  setIsSidebarOpen(true);
                }
              }}
              aria-label="Codebase Search"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                activeActivity === "search" && isSidebarOpen
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
              title="Codebase Intelligence Search"
            >
              <Search size={18} />
            </button>

            {/* Skills & Plugins Icon */}
            <button
              type="button"
              onClick={() => {
                if (activeActivity === "skills" && isSidebarOpen) {
                  setIsSidebarOpen(false);
                } else {
                  setActiveActivity("skills");
                  setIsSidebarOpen(true);
                }
              }}
              aria-label="Skills"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                activeActivity === "skills" && isSidebarOpen
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
              title="Antigravity Skills & Customizations"
            >
              <Wand2 size={18} />
            </button>

            {/* Terminal Drawer Toggle Icon */}
            <button
              type="button"
              onClick={() => setIsTerminalOpen((v) => !v)}
              aria-label="Toggle Terminal"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isTerminalOpen
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
              title="Toggle Bottom Terminal Drawer (Ctrl+`)"
            >
              <TerminalIcon size={18} />
            </button>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => alert("Antigravity Settings: Workspace sandboxed, Gemini Model 2.5, Strict security gate active.")}
              aria-label="Settings"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent transition"
              title="Settings"
            >
              <Settings size={17} />
            </button>
          </div>
        </aside>

        {/* ========================================================
            PRIMARY SIDEBAR (Collapsible 260px-320px)
        ======================================================== */}
        {isSidebarOpen && (
          <aside className="w-64 sm:w-72 border-r border-border bg-sidebar flex flex-col shrink-0 z-10 transition-all duration-200">
            {activeActivity === "explorer" && (
              <AntigravityExplorer
                onOpenFile={handleOpenFile}
                activeFilePath={tabs.find((t) => t.id === activeTabId)?.filePath}
                refreshTrigger={refreshTrigger}
              />
            )}

            {activeActivity === "skills" && (
              <div className="flex flex-col h-full bg-sidebar text-xs p-3 space-y-3 overflow-y-auto custom-scrollbar">
                <span className="font-bold uppercase tracking-wider text-[11px] text-muted-foreground">
                  Antigravity Skills
                </span>
                <div className="space-y-2">
                  {[
                    { name: "agy-customizations", desc: "Guide & reference for Antigravity rules, skills, plugins, and hooks.", badge: "Builtin" },
                    { name: "automation", desc: "Interactive guide to design and schedule recurring background automations.", badge: "Automation" },
                    { name: "generative_ui", desc: "Render rich interactive HTML widgets inline in chat or artifacts.", badge: "UI/UX" },
                    { name: "plugin", desc: "Package namespaced bundles of skills, agents, rules, and MCP servers.", badge: "Plugins" },
                    { name: "antigravity_guide", desc: "Comprehensive documentation and quick reference for Antigravity IDE.", badge: "Docs" },
                  ].map((skill) => (
                    <div key={skill.name} className="p-2.5 rounded-lg border border-border bg-card space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-primary font-mono text-[11px]">{skill.name}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-secondary text-foreground border border-border">{skill.badge}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">{skill.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeActivity === "search" && (
              <div className="flex flex-col h-full bg-sidebar text-xs p-3 space-y-3">
                <span className="font-bold uppercase tracking-wider text-[11px] text-muted-foreground">
                  Codebase Search
                </span>
                <input
                  type="text"
                  placeholder="Cari simbol, function, class..."
                  aria-label="Cari simbol"
                  className="w-full bg-background border border-border rounded px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary font-mono"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleExecuteTerminal(`node -e "console.log('Search symbol:', '${(e.target as any).value}');"`);
                    }
                  }}
                />
                <p className="text-[11px] text-muted-foreground">Tekan Enter untuk mencari simbol di seluruh basis kode.</p>
              </div>
            )}

            {activeActivity === "agent" && (
              <div className="flex flex-col h-full overflow-hidden">
                {sessionSidebar || (
                  <div className="flex flex-col h-full bg-sidebar text-xs p-3 space-y-2">
                    <span className="font-bold uppercase tracking-wider text-[11px] text-muted-foreground">
                      Antigravity Sessions
                    </span>
                    <p className="text-[11px] text-muted-foreground">
                      Gunakan panel di sebelah kanan untuk memulai sesi otonom baru atau memilih subagent.
                    </p>
                  </div>
                )}
              </div>
            )}
          </aside>
        )}

        {/* ========================================================
            CENTER & RIGHT WORKSPACE (Editor, Terminal & Agent)
        ======================================================== */}
        <div className="flex flex-1 min-w-0 min-h-0">
          {/* CENTER: EDITOR + BOTTOM TERMINAL DRAWER */}
          <div className="flex flex-1 flex-col min-w-0 min-h-0 bg-background border-r border-border">
            {/* Center Multi-Tab Code & Artifact Editor */}
            <div className="flex-1 min-h-0 min-w-0 overflow-hidden">
              <AntigravityEditor
                tabs={tabs}
                activeTabId={activeTabId}
                onSelectTab={setActiveTabId}
                onCloseTab={handleCloseTab}
                onUpdateContent={handleUpdateContent}
                onSaveFile={handleSaveFile}
                onRunFileInTerminal={(filePath) => {
                  setIsTerminalOpen(true);
                  handleExecuteTerminal(`node ${filePath}`);
                }}
              />
            </div>

            {/* ========================================================
                BOTTOM DRAWER: TERMINAL & OUTPUT
            ======================================================== */}
            {isTerminalOpen && (
              <div className="h-64 sm:h-72 border-t border-border bg-card flex flex-col shrink-0 select-text font-mono z-30">
                {/* Drawer Header Tabs */}
                <div className="flex items-center justify-between border-b border-border px-2.5 py-1 bg-secondary select-none text-xs">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setTerminalActiveTab("terminal")}
                      className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition ${
                        terminalActiveTab === "terminal"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <TerminalIcon size={12} />
                      <span>Terminal</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTerminalActiveTab("output")}
                      className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition ${
                        terminalActiveTab === "output"
                          ? "bg-card text-foreground border border-border"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span>Output</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTerminalActiveTab("problems")}
                      className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition ${
                        terminalActiveTab === "problems"
                          ? "bg-card text-foreground border border-border"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span>Problems (0)</span>
                    </button>
                  </div>

                  {/* Presets and Close */}
                  <div className="flex items-center gap-1.5">
                    <div className="hidden sm:flex items-center gap-1">
                      {["node -v", "git status", "dir"].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => handleExecuteTerminal(p)}
                          className="px-1.5 py-0.5 rounded text-[10px] bg-card border border-border hover:bg-accent text-foreground transition"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsTerminalOpen(false)}
                      aria-label="Close Terminal Drawer"
                      className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-accent"
                      title="Close Terminal Drawer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>

                {/* Terminal Content Body */}
                <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs custom-scrollbar">
                  <div className="text-[11px] text-muted-foreground select-none border-b border-border pb-1.5">
                    DNA AI Antigravity Interactive Sandbox Terminal [v2.0]
                    <br />
                    Environment: Isolated Per-User Workspace / Writable Sandbox
                  </div>

                  {terminalLogs.map((log) => (
                    <div key={log.id} className="space-y-1">
                      <div className="flex items-center gap-2 text-primary font-semibold">
                        <span className="text-muted-foreground select-none">PS &gt;</span>
                        <span>{log.command}</span>
                        <span
                          className={`ml-auto text-[9px] px-1.5 py-0.5 rounded font-mono ${
                            log.exitCode === 0
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-600/30"
                              : "bg-red-500/15 text-red-700 dark:text-red-300 border border-red-600/30"
                          }`}
                        >
                          exit {log.exitCode}
                        </span>
                      </div>
                      {log.stdout && (
                        <pre className="overflow-x-auto whitespace-pre-wrap leading-relaxed text-foreground bg-background p-2 rounded border border-border">
                          {log.stdout}
                        </pre>
                      )}
                      {log.stderr && (
                        <pre className="overflow-x-auto whitespace-pre-wrap leading-relaxed text-red-700 dark:text-red-300 bg-red-500/10 p-2 rounded border border-red-500/30">
                          {log.stderr}
                        </pre>
                      )}
                    </div>
                  ))}

                  {terminalRunning && (
                    <div className="flex items-center gap-2 text-primary text-xs py-1">
                      <RotateCw size={12} className="animate-spin" />
                      <span>Menjalankan di sandbox...</span>
                    </div>
                  )}

                  <div ref={terminalEndRef} />
                </div>

                {/* Terminal Input Bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleExecuteTerminal();
                  }}
                  className="flex items-center gap-2 border-t border-border bg-secondary p-2"
                >
                  <span className="text-primary font-bold select-none text-xs">PS &gt;</span>
                  <input
                    type="text"
                    value={terminalInput}
                    onChange={(e) => setTerminalInput(e.target.value)}
                    placeholder="Ketik perintah terminal (e.g. dir, node isEven.js, node --test isEven.test.js)..."
                    disabled={terminalRunning}
                    className="flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground font-mono"
                  />
                  <button
                    type="submit"
                    disabled={!terminalInput.trim() || terminalRunning}
                    className="flex items-center gap-1 rounded bg-primary hover:opacity-90 text-primary-foreground px-2.5 py-1 text-xs font-semibold disabled:opacity-40"
                  >
                    <Play size={10} fill="currentColor" />
                    <span>Run</span>
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* RIGHT: ANTIGRAVITY AGENT PAIR-PROGRAMMER (CHILDREN) */}
          <div className="flex flex-col h-full w-[420px] lg:w-[480px] xl:w-[540px] shrink-0 border-l border-border bg-card overflow-hidden">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
