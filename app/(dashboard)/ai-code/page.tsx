"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Code2,
  Send,
  Loader2,
  Copy,
  Check,
  FileCode2,
  Terminal,
  Eye,
  FolderOpen,
  RefreshCw,
  Maximize2,
  Download,
  X,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Save,
  Undo2,
  Globe,
  Wrench,
  Smartphone,
  Tablet,
  Monitor,
  Plus,
  PanelLeft,
  PanelLeftClose,
  Trash2,
  Edit3,
  Search,
  Folder,
  MessageSquare,
  Columns,
  Play,
  Zap,
} from "lucide-react";


import { toast } from "sonner";
import { useLanguage } from "@/components/shared/language-provider";

import { AntigravitySlashMenu } from "@/components/antigravity/antigravity-slash-menu";
import {
  ANTIGRAVITY_SLASH_COMMANDS,
  type SlashCommand,
} from "@/components/antigravity/slash-commands";

import { addNotification } from "@/components/notifications/notification-store";
import {
  requestNotificationPermission,
  sendBackgroundNotification,
} from "@/lib/push-notification";

import {
  buildPreviewHtml,
  getInitialPreviewFile,
  canPreviewProject,
  getPreviewFiles,
  type PreviewFile,
} from "@/lib/ai-code-preview";

type GeneratedFile = PreviewFile;

type GeneratedProject = {
  projectName: string;
  type: "web" | "game" | "software";
  description: string;
  files: GeneratedFile[];
};

export type CodeCategory = "all" | "web" | "software" | "fix" | "general";

export type CodeSession = {
  id: string;
  title: string;
  category: "web" | "software" | "fix" | "general";
  mode: "web" | "software" | "fix";
  createdAt: number;
  updatedAt: number;
  prompt: string;
  codeContext: string;
  fileName: string;
  project: GeneratedProject | null;
  previewProjectFiles: GeneratedFile[];
};

export const CODE_CATEGORIES: {
  id: CodeCategory;
  labelId: string;
  labelEn: string;
  icon: string;
  badgeColor: string;
}[] = [
  { id: "all", labelId: "Semua", labelEn: "All", icon: "", badgeColor: "bg-secondary text-foreground border-border" },
  { id: "web", labelId: "Web & UI", labelEn: "Web & UI", icon: "", badgeColor: "bg-primary/10 text-primary border-primary/30" },
  { id: "software", labelId: "Software & Backend", labelEn: "Software & Backend", icon: "", badgeColor: "bg-secondary text-foreground border-border" },
  { id: "fix", labelId: "Perbaiki Error", labelEn: "Fix Code", icon: "", badgeColor: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-600/30" },
  { id: "general", labelId: "Umum", labelEn: "General", icon: "", badgeColor: "bg-secondary text-muted-foreground border-border" },
];

const CODE_SESSIONS_STORAGE_KEY = "dna_ai_code_sessions_v1";

function createNewCodeSession(
  mode: "web" | "software" | "fix" = "web",
  category: "web" | "software" | "fix" | "general" = "web",
  isEn = false
): CodeSession {
  const defaultTitle =
    mode === "fix"
      ? (isEn ? "New Bug Fix" : "Perbaikan Kode Baru")
      : mode === "software"
      ? (isEn ? "New Software / Script" : "Program / Skrip Baru")
      : (isEn ? "New Web Project" : "Proyek Web Baru");


  return {
    id: "codesession-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7),
    title: defaultTitle,
    category,
    mode,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    prompt: "",
    codeContext: "",
    fileName: "",
    project: null,
    previewProjectFiles: [],
  };
}

function formatTimeAgo(timestamp: number, locale = "id"): string {
  if (!timestamp) return "";
  const diff = Math.floor((Date.now() - timestamp) / 1000);
  const isEn = locale === "en";
  if (diff < 60) return isEn ? "Just now" : "Barusan";
  if (diff < 3600) return `${Math.floor(diff / 60)} ${isEn ? "m ago" : "m lalu"}`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ${isEn ? "h ago" : "j lalu"}`;
  return new Date(timestamp).toLocaleDateString(isEn ? "en-US" : "id-ID", {
    month: "short",
    day: "numeric",
  });
}

type PreviewResponse = {
  available: boolean;
  files: GeneratedFile[];
};

type AICodeResponse = {
  success?: boolean;
  project?: GeneratedProject;
  preview?: PreviewResponse;
  result?: string;
  model?: string;
  feature?: string;
  outputType?: string;
  error?: string;
};

export default function AICodePage() {
  const { locale } = useLanguage();

  const isEnglish = locale === "en";

  // Codex Modes: web (Modern Web App), software (Software & Backend), fix (Perbaiki Kode)
  const [mode, setMode] = useState<"web" | "software" | "fix">("web");
  const [deviceMode, setDeviceMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [builderTab, setBuilderTab] = useState<"preview" | "code" | "split">("preview");


  const [prompt, setPrompt] = useState("");
  const [codeContext, setCodeContext] = useState("");
  const [fileName, setFileName] = useState("");
  const [project, setProject] = useState<GeneratedProject | null>(null);
  const isRegenerate = Boolean(project);
  const [previewProjectFiles, setPreviewProjectFiles] = useState<GeneratedFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<GeneratedFile | null>(null);

  // Multi-Project / Session States
  const [sessions, setSessions] = useState<CodeSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<CodeCategory>("all");
  const [sessionSearch, setSessionSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [categoryMenuSessionId, setCategoryMenuSessionId] = useState<string | null>(null);
  // Universal Multi-Platform App Exporter State
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<string | null>(null);
  const isInitialLoadRef = useRef(true);

  // Antigravity Slash Commands State
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [slashFilter, setSlashFilter] = useState("");
  const [slashIndex, setSlashIndex] = useState(0);

  function handleSelectSlashCommand(command: SlashCommand) {
    setPrompt(`${command.command} `);
    setSlashMenuOpen(false);
  }

  // 1. Inisialisasi daftar sesi project dari LocalStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CODE_SESSIONS_STORAGE_KEY);
      if (raw) {
        const parsed: CodeSession[] = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);
          setActiveSessionId(parsed[0].id);
          const validMode = (parsed[0].mode === "fix" || parsed[0].mode === "software") ? parsed[0].mode : "web";
          setMode(validMode);
          setPrompt(parsed[0].prompt || "");
          setCodeContext(parsed[0].codeContext || "");
          setFileName(parsed[0].fileName || "");
          setProject(parsed[0].project || null);
          setPreviewProjectFiles(parsed[0].previewProjectFiles || []);
          isInitialLoadRef.current = false;
          return;
        }
      }
    } catch (e) {
      console.error("Error loading code sessions:", e);
    }
    const defaultSession = createNewCodeSession("web", "web", locale === "en");
    setSessions([defaultSession]);
    setActiveSessionId(defaultSession.id);
    isInitialLoadRef.current = false;
  }, []);

  // Cek apakah ada prompt remix dari Showcase Gallery
  useEffect(() => {
    try {
      const incomingPrompt =
        sessionStorage.getItem("ai_code_remix_prompt") ||
        sessionStorage.getItem("showcase_prompt");
      if (incomingPrompt) {
        setPrompt(incomingPrompt);
        const incomingCategory = sessionStorage.getItem("showcase_category") || "web";
        if (incomingCategory === "software" || incomingCategory === "fix") {
          setMode(incomingCategory);
          setSelectedCategory(incomingCategory);
        } else {
          setMode("web");
          setSelectedCategory("web");
        }
        sessionStorage.removeItem("ai_code_remix_prompt");
        sessionStorage.removeItem("showcase_prompt");
        sessionStorage.removeItem("showcase_category");
      }
    } catch {}
  }, []);

  // 2. Sinkronkan perubahan project/prompt/mode ke session yang aktif dan LocalStorage
  useEffect(() => {
    if (isInitialLoadRef.current || !activeSessionId) return;

    setSessions((prev) => {
      let changed = false;
      const updated = prev.map((s) => {
        if (s.id === activeSessionId) {
          let newTitle = s.title;
          const defaultTitles = [
            "Proyek Web Baru",
            "New Web Project",
            "Perbaikan Kode Baru",
            "New Bug Fix",
            "Program / Skrip Baru",
            "New Software / Script",
          ];
          if (defaultTitles.includes(s.title)) {
            if (project?.projectName) {
              newTitle = project.projectName;
            } else if (prompt.trim()) {
              newTitle = prompt.slice(0, 30).trim() + (prompt.length > 30 ? "..." : "");
            }
          }
          changed = true;
          return {
            ...s,
            title: newTitle,
            mode,
            prompt,
            codeContext,
            fileName,
            project,
            previewProjectFiles,
            updatedAt: Date.now(),
          };
        }
        return s;
      });

      if (changed) {
        try {
          localStorage.setItem(CODE_SESSIONS_STORAGE_KEY, JSON.stringify(updated));
        } catch {}
      }
      return updated;
    });
  }, [project, prompt, mode, codeContext, fileName, previewProjectFiles, activeSessionId]);

  function handleSelectSession(targetId: string) {
    if (targetId === activeSessionId) {
      setMobileSidebarOpen(false);
      return;
    }
    const target = sessions.find((s) => s.id === targetId);
    if (!target) return;
    setActiveSessionId(targetId);
    setMode(target.mode || "web");
    setPrompt(target.prompt || "");
    setCodeContext(target.codeContext || "");
    setFileName(target.fileName || "");
    setProject(target.project || null);
    setPreviewProjectFiles(target.previewProjectFiles || []);
    setSelectedFile(target.project?.files?.[0] || null);
    setError("");
    setMobileSidebarOpen(false);
  }

  function handleCreateNewProject(category?: "web" | "software" | "fix" | "general") {
    const targetMode = category === "fix" ? "fix" : category === "software" ? "software" : "web";
    const cat = category || (selectedCategory === "all" ? targetMode : selectedCategory);
    const fresh = createNewCodeSession(targetMode, cat, isEnglish);
    setSessions((prev) => {
      const next = [fresh, ...prev];
      try {
        localStorage.setItem(CODE_SESSIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setActiveSessionId(fresh.id);
    setMode(targetMode);
    setPrompt("");
    setCodeContext("");
    setFileName("");
    setProject(null);
    setPreviewProjectFiles([]);
    setSelectedFile(null);
    setError("");
    setMobileSidebarOpen(false);
  }

  function handleDeleteSession(targetId: string, e?: React.MouseEvent) {
    e?.stopPropagation();
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== targetId);
      if (remaining.length === 0) {
        const fresh = createNewCodeSession("web", "web", isEnglish);
        remaining.push(fresh);
        setActiveSessionId(fresh.id);
        setMode("web");
        setPrompt("");
        setCodeContext("");
        setFileName("");
        setProject(null);
        setPreviewProjectFiles([]);
        setSelectedFile(null);
      } else if (activeSessionId === targetId) {
        const nextActive = remaining[0];
        setActiveSessionId(nextActive.id);
        setMode(nextActive.mode || "web");
        setPrompt(nextActive.prompt || "");
        setCodeContext(nextActive.codeContext || "");
        setFileName(nextActive.fileName || "");
        setProject(nextActive.project || null);
        setPreviewProjectFiles(nextActive.previewProjectFiles || []);
        setSelectedFile(nextActive.project?.files?.[0] || null);
      }
      try {
        localStorage.setItem(CODE_SESSIONS_STORAGE_KEY, JSON.stringify(remaining));
      } catch {}
      return remaining;
    });
  }

  function handleStartRename(session: CodeSession, e?: React.MouseEvent) {
    e?.stopPropagation();
    setEditingSessionId(session.id);
    setEditingTitle(session.title);
  }

  function handleSaveRename(targetId: string) {
    if (!editingTitle.trim()) {
      setEditingSessionId(null);
      return;
    }
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === targetId ? { ...s, title: editingTitle.trim() } : s));
      try {
        localStorage.setItem(CODE_SESSIONS_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setEditingSessionId(null);
  }

  function handleChangeCategory(targetId: string, newCat: "web" | "software" | "fix" | "general", e?: React.MouseEvent) {
    e?.stopPropagation();
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === targetId ? { ...s, category: newCat } : s));
      try {
        localStorage.setItem(CODE_SESSIONS_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setCategoryMenuSessionId(null);
  }

  const currentSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const activeCategoryMeta = CODE_CATEGORIES.find((c) => c.id === currentSession?.category) || CODE_CATEGORIES[1];

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const matchCategory = selectedCategory === "all" || s.category === selectedCategory;
      const matchSearch =
        !sessionSearch.trim() ||
        s.title.toLowerCase().includes(sessionSearch.toLowerCase().trim());
      return matchCategory && matchSearch;
    });
  }, [sessions, selectedCategory, sessionSearch]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [copied, setCopied] =
    useState(false);

  const [previewKey, setPreviewKey] =
    useState(0);

  const [previewFullscreen, setPreviewFullscreen] =
    useState(false);

  // File editor
  const [isEditing, setIsEditing] =
    useState(false);

  const [editingContent, setEditingContent] =
    useState("");

  const [editorDirty, setEditorDirty] =
    useState(false);

  /**
   * File yang digunakan oleh Live Preview.
   *
   * Backend sekarang menyediakan:
   *
   * data.preview.files
   *
   * Jika response tersebut tidak tersedia,
   * frontend menggunakan project.files sebagai
   * fallback agar kompatibel dengan response lama.
   */
  const filesForPreview =
    previewProjectFiles.length > 0
      ? previewProjectFiles
      : project?.files ?? [];

  /**
   * HTML final untuk iframe.
   */
  const previewHtml = useMemo(() => {
    if (
      filesForPreview.length ===
      0
    ) {
      return "";
    }

    return buildPreviewHtml(
      filesForPreview
    );
  }, [filesForPreview]);

  /**
   * Apakah project mempunyai file HTML
   * yang dapat dipreview.
   */
  const hasPreview =
    filesForPreview.length > 0
      ? canPreviewProject(
          filesForPreview
        )
      : false;

  /**
   * File yang ditampilkan pada explorer.
   *
   * Untuk file explorer kita menggunakan
   * seluruh project, bukan hanya file preview.
   */
  const projectFiles = useMemo(() => {
    if (!project) {
      return [];
    }

    return project.files;
  }, [project]);

  /**
   * File yang benar-benar dapat diproses
   * oleh Live Preview.
   */
  const previewFiles = useMemo(() => {
    return getPreviewFiles(
      filesForPreview
    );
  }, [filesForPreview]);

  /**
   * Menutup fullscreen menggunakan tombol Escape.
   */
  useEffect(() => {
    if (!previewFullscreen) {
      return;
    }

    function handleKeyDown(
      event: KeyboardEvent
    ) {
      if (
        event.key === "Escape"
      ) {
        setPreviewFullscreen(
          false
        );
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    previewFullscreen,
  ]);

  /**
   * Generate project dari AI.
   */
  async function generateCode() {
    if (editorDirty) {
      setError(
        isEnglish
          ? "Please save or cancel your file changes before regenerating."
          : "Simpan atau batalkan perubahan file terlebih dahulu sebelum regenerate."
      );
      return;
    }

    if (!prompt.trim()) {
      setError(
        isEnglish
          ? "Please describe what you want to build."
          : "Jelaskan terlebih dahulu apa yang ingin kamu buat."
      );

      return;
    }

    const regenerateMode = Boolean(project);

    // Minta izin notifikasi HP agar siap mengirim pemberitahuan saat user buka aplikasi lain
    requestNotificationPermission().catch(() => {});

    setLoading(true);
    setError("");
    setCopied(false);

    // Saat regenerate, project lama tetap ditampilkan sampai
    // project baru berhasil diterima agar UI tidak kosong.
    if (!regenerateMode) {
      setProject(null);
      setPreviewProjectFiles([]);
      setSelectedFile(null);
      setPreviewKey(0);
    }

    try {
      const response =
        await fetch(
          "/api/ai-code",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              prompt:
                prompt.trim(),

              codeContext:
                codeContext,

              fileName:
                fileName,

              locale:
                locale === "en"
                  ? "en"
                  : "id",

              mode,

              // Jika project sudah ada, backend akan memakai
              // project tersebut sebagai source of truth dan
              // menerapkan prompt terbaru sebagai perubahan.
              existingProject:
                project ?? undefined,
            }),
          }
        );

      const rawText = await response.text();
      let data: AICodeResponse | null = null;

      try {
        data = JSON.parse(rawText);
      } catch {
        // Respons bukan JSON (misal HTML error dari proxy / gateway)
      }

      if (!response.ok) {
        const errorMsg =
          data?.error ||
          (rawText.includes("504") || rawText.includes("TIMEOUT")
            ? (isEnglish ? "AI processing timed out. Please try again." : "Waktu tunggu server AI habis (Timeout 504). Silakan coba klik 'Build Project' kembali.")
            : (isEnglish
                ? "An error occurred while building the project."
                : "Terjadi kesalahan saat membangun project."));
        throw new Error(errorMsg);
      }

      if (!data) {
        throw new Error(
          isEnglish
            ? "The server returned an invalid response."
            : "Server mengembalikan response yang tidak valid."
        );
      }

      if (
        !data?.project ||
        typeof data.project !==
          "object"
      ) {
        throw new Error(
          isEnglish
            ? "AI did not return a valid project."
            : "AI tidak mengembalikan project yang valid."
        );
      }

      if (
        !Array.isArray(
          data.project.files
        )
      ) {
        throw new Error(
          isEnglish
            ? "The generated project has no valid files."
            : "Project hasil AI tidak memiliki file yang valid."
        );
      }

      const generatedProject =
        data.project;

      /**
       * Validasi dasar project.
       */
      const validProjectFiles =
        getPreviewFiles(
          generatedProject.files
        );

      if (
        validProjectFiles.length ===
        0
      ) {
        throw new Error(
          isEnglish
            ? "AI did not generate usable project files."
            : "AI tidak menghasilkan file project yang dapat digunakan."
        );
      }

      /**
       * Ambil file preview dari API.
       *
       * Jika backend menyediakan preview.files,
       * gunakan daftar tersebut.
       *
       * Jika tidak tersedia, gunakan file project.
       */
      const backendPreviewFiles =
        Array.isArray(
          data.preview?.files
        )
          ? getPreviewFiles(
              data.preview.files
            )
          : [];

      const validPreviewFiles =
        backendPreviewFiles.length >
        0
          ? backendPreviewFiles
          : validProjectFiles;

      /**
       * Normalisasi project sebelum disimpan
       * ke state frontend.
       */
      const normalizedProject: GeneratedProject =
        {
          projectName:
            typeof generatedProject.projectName ===
              "string" &&
            generatedProject.projectName.trim()
              ? generatedProject.projectName.trim()
              : "AI Project",

          type:
            generatedProject.type ===
              "web" ||
            generatedProject.type ===
              "game" ||
            generatedProject.type ===
              "software"
              ? generatedProject.type
              : "web",

          description:
            typeof generatedProject.description ===
              "string"
              ? generatedProject.description.trim()
              : "",

          files:
            validProjectFiles,
        };

      setProject(
        normalizedProject
      );

      setPreviewProjectFiles(
        validPreviewFiles
      );

      /**
       * Pilih index.html sebagai file awal.
       */
      const initialFile =
        getInitialPreviewFile(
          validProjectFiles
        );

      setSelectedFile(
        initialFile
      );

      /**
       * Memaksa iframe membuat
       * preview project terbaru.
       */
      setPreviewKey(
        (value) =>
          value + 1
      );

      // Automatically switch to Live Preview tab (v0 style)
      setBuilderTab("preview");


      /*
       * =========================================================
       * SIMPAN KE HISTORY
       * =========================================================
       *
       * History sekarang menyimpan project lengkap,
       * termasuk seluruh isi source code setiap file.
       *
       * Kegagalan history tidak boleh membuat project AI yang
       * sudah berhasil dibuat dianggap gagal.
       */

      let historyResult = "";

      try {
        historyResult = JSON.stringify({
          project:
            normalizedProject,

          mode:
            regenerateMode
              ? "regenerate"
              : "build",
        });

        await fetch(
          "/api/history",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              title:
                regenerateMode
                  ? "AI Code Project diperbarui"
                  : "AI Code Project dibuat",

              feature: "AI Code",

              prompt:
                prompt.trim(),

              result:
                historyResult,
            }),
          }
        );
      } catch (historyError) {
        console.warn(
          "Gagal menyimpan history AI Code:",
          historyError
        );
      }

      /*
       * =========================================================
       * NOTIFIKASI
       * =========================================================
       *
       * Notification memakai notification-store yang sudah
       * digunakan oleh Navbar. Karena store tersebut memiliki
       * subscription, badge notifikasi akan ikut diperbarui.
       */
      addNotification({
        feature: "AI Code",

        title: regenerateMode
          ? isEnglish
            ? "AI Code project updated"
            : "Project AI Code diperbarui"
          : isEnglish
          ? "AI Code project ready"
          : "Project AI Code selesai",

        message: isEnglish
          ? `${normalizedProject.projectName} is ready with ${normalizedProject.files.length} file${normalizedProject.files.length === 1 ? "" : "s"}.`
          : `${normalizedProject.projectName} berhasil ${regenerateMode ? "diperbarui" : "dibuat"} dengan ${normalizedProject.files.length} file.`,

        type: "success",

        result: historyResult,
      });

      // Kirim notifikasi HP jika pengguna sedang membuka game atau aplikasi lain
      if (typeof document !== "undefined" && document.hidden) {
        const notifTitle =
          mode === "fix"
            ? "DNA AI Code - Kodingan Diperbaiki"
            : mode === "software"
            ? "DNA AI Code - Software Selesai"
            : "DNA AI Code - Web App Selesai";

        const previewMsg = isEnglish
          ? `"${normalizedProject.projectName}" (${normalizedProject.files.length} files) is ready! Tap to view.`
          : `"${normalizedProject.projectName}" (${normalizedProject.files.length} file) sudah siap! Ketuk untuk melihat hasilnya.`;

        sendBackgroundNotification({
          title: notifTitle,
          body: previewMsg,
          url: "/ai-code",
          tag: "dna-ai-code-done",
        }).catch(() => {});
      }
    } catch (err) {
      if (typeof document !== "undefined" && document.hidden) {
        sendBackgroundNotification({
          title: "DNA AI Code - Pemberitahuan",
          body: isEnglish
            ? "An error occurred while generating code. Tap to check."
            : "Terjadi kendala saat membuat kodingan AI. Ketuk untuk memeriksa.",
          url: "/ai-code",
          tag: "dna-ai-code-error",
        }).catch(() => {});
      }

      const rawMsg = err instanceof Error ? err.message : "";
      const isNetworkOrDown =
        rawMsg.toLowerCase().includes("failed to fetch") ||
        rawMsg.toLowerCase().includes("network");

      setError(
        isNetworkOrDown
          ? (isEnglish
              ? "Connection to server failed. Please ensure your connection is active and try again."
              : "Koneksi ke server terputus. Pastikan koneksi aktif dan coba klik kirim kembali.")
          : rawMsg ||
            (isEnglish
              ? "An unexpected error occurred."
              : "Terjadi kesalahan yang tidak diketahui.")
      );
    } finally {
      setLoading(false);
    }
  }

  /**
   * Menyalin source code file yang dipilih.
   */
  async function copySelectedFile() {
    if (!selectedFile) {
      return;
    }

    try {
      await navigator.clipboard.writeText(
        isEditing
          ? editingContent
          : selectedFile.content
      );

      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setCopied(false);
    }
  }

  /**
   * Mulai edit file.
   */
  function startEditing() {
    if (!selectedFile) {
      return;
    }

    setEditingContent(
      selectedFile.content
    );

    setEditorDirty(false);
    setIsEditing(true);
    setCopied(false);
    setError("");
  }

  /**
   * Batalkan perubahan file.
   */
  function cancelEditing() {
    if (!selectedFile) {
      return;
    }

    setEditingContent(
      selectedFile.content
    );

    setEditorDirty(false);
    setIsEditing(false);
    setError("");
  }

  /**
   * Simpan perubahan file.
   */
  function saveFileChanges() {
    if (!project || !selectedFile) {
      return;
    }

    const updatedFiles =
      project.files.map((file) =>
        file.path === selectedFile.path
          ? {
              ...file,
              content: editingContent,
            }
          : file
      );

    const updatedProject: GeneratedProject = {
      ...project,
      files: updatedFiles,
    };

    const updatedSelectedFile =
      updatedFiles.find(
        (file) =>
          file.path === selectedFile.path
      );

    if (!updatedSelectedFile) {
      return;
    }

    setProject(updatedProject);

    setPreviewProjectFiles(
      updatedFiles
    );

    setSelectedFile(
      updatedSelectedFile
    );

    setEditingContent(
      updatedSelectedFile.content
    );

    setEditorDirty(false);
    setIsEditing(false);
    setCopied(false);
    setError("");

    setPreviewKey(
      (value) =>
        value + 1
    );
  }

  /**
   * Refresh Live Preview.
   */
  function refreshPreview() {
    if (!hasPreview || editorDirty) {
      return;
    }

    setPreviewKey(
      (value) =>
        value + 1
    );
  }

  /**
   * 1-Click Salin Kode HTML / Tailwind.
   */
  const copyHtmlCode = () => {
    const htmlFile =
      project?.files.find((f) => f.path.toLowerCase().endsWith(".html")) ||
      selectedFile;
    if (htmlFile) {
      navigator.clipboard.writeText(htmlFile.content);
      setCopied(true);
      toast.success(
        isEnglish
          ? "HTML / Tailwind code copied to clipboard!"
          : "Kode HTML / Tailwind berhasil disalin!"
      );
      setTimeout(() => setCopied(false), 2000);
    }
  };


  /**
   * Universal Multi-Platform App Exporter (APK, Windows, Linux, HTML, ZIP).
   */
  async function downloadProject(format: "zip" | "apk" | "windows" | "linux" | "single-html" = "zip") {
    if (editorDirty) {
      setError(
        isEnglish
          ? "Please save or cancel your file changes before downloading."
          : "Simpan atau batalkan perubahan file terlebih dahulu sebelum download."
      );
      return;
    }

    if (
      !project ||
      !Array.isArray(project.files) ||
      project.files.length === 0
    ) {
      return;
    }

    try {
      setError("");
      setExportingFormat(format);

      const response = await fetch(
        "/api/ai-code/export",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            projectName:
              project.projectName,
            files:
              project.files,
            format,
          }),
        }
      );

      if (!response.ok) {
        let message =
          isEnglish
            ? "Failed to download the project."
            : "Gagal mengunduh project.";

        try {
          const data =
            await response.json();

          if (
            typeof data?.error ===
            "string"
          ) {
            message =
              data.error;
          }
        } catch {
          // Gunakan pesan default.
        }

        throw new Error(
          message
        );
      }

      const blob =
        await response.blob();

      const url =
        window.URL.createObjectURL(
          blob
        );

      const anchor =
        document.createElement(
          "a"
        );

      anchor.href = url;

      const safeName = project.projectName || "ai-project";
      if (format === "apk") {
        anchor.download = `${safeName}.apk`;
      } else if (format === "windows") {
        anchor.download = `${safeName}-windows-app.zip`;
      } else if (format === "linux") {
        anchor.download = `${safeName}-linux-app.zip`;
      } else if (format === "single-html") {
        anchor.download = `${safeName}.html`;
      } else {
        anchor.download = `${safeName}.zip`;
      }

      document.body.appendChild(
        anchor
      );

      anchor.click();

      anchor.remove();

      window.URL.revokeObjectURL(
        url
      );

      const formatLabels: Record<string, string> = {
        apk: "Android APK (.apk)",
        windows: "Windows Desktop App (.exe)",
        linux: "Linux Desktop App",
        "single-html": "Single HTML File",
        zip: "ZIP Source Code",
      };

      toast.success(
        isEnglish
          ? `Successfully downloaded ${formatLabels[format] || format}!`
          : `Berhasil mengunduh ${formatLabels[format] || format}!`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isEnglish
          ? "Failed to download the project."
          : "Gagal mengunduh project.";
      setError(msg);
      toast.error(msg);
    } finally {
      setExportingFormat(null);
    }
  }

  /**
   * Membuka/menutup fullscreen.
   */
  function toggleFullscreen() {
    setPreviewFullscreen(
      (value) =>
        !value
    );
  }

  /**
   * Memilih file dari explorer.
   */
  function handleSelectFile(
    file: GeneratedFile
  ) {
    if (
      editorDirty &&
      selectedFile?.path !== file.path
    ) {
      setError(
        isEnglish
          ? "Save or cancel your current changes before selecting another file."
          : "Simpan atau batalkan perubahan terlebih dahulu sebelum memilih file lain."
      );

      return;
    }

    setSelectedFile(file);
    setCopied(false);
    setError("");
    setIsEditing(false);
    setEditingContent(file.content);
    setEditorDirty(false);
  }

  /**
   * Label status project.
   */
  const projectStatus =
    project
      ? hasPreview
        ? isEnglish
          ? "Live Preview Ready"
          : "Live Preview Siap"
        : isEnglish
        ? "Project Generated"
        : "Project Berhasil Dibuat"
      : "";

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full p-4 space-y-3 bg-sidebar text-sidebar-foreground">
      {/* HEADER */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <Code2 size={18} className="text-primary" />
          <span className="text-xs sm:text-sm font-bold text-foreground tracking-wide">
            {isEnglish ? "Projects & Sessions" : "Daftar Proyek AI"}
          </span>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-foreground border border-border">
            {sessions.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            setMobileSidebarOpen(false);
          }}
          aria-label={isEnglish ? "Close sidebar" : "Tutup sidebar"}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground md:hidden"
          title={isEnglish ? "Close" : "Tutup"}
        >
          <X size={18} />
        </button>
      </div>

      {/* + PROYEK BARU BUTTON */}
      <button
        type="button"
        onClick={() => handleCreateNewProject()}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs sm:text-sm font-semibold text-primary-foreground transition hover:opacity-90 active:opacity-80"
      >
        <Plus size={16} />
        <span>{isEnglish ? "+ New Project" : "+ Proyek Baru"}</span>
      </button>

      {/* SEARCH INPUT */}
      <div className="relative">
        <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={sessionSearch}
          onChange={(e) => setSessionSearch(e.target.value)}
          placeholder={isEnglish ? "Search projects..." : "Cari proyek..."}
          aria-label={isEnglish ? "Search projects" : "Cari proyek"}
          className="min-h-[40px] w-full rounded-xl border border-border bg-background pl-8 pr-8 py-1.5 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
        />
        {sessionSearch && (
          <button
            type="button"
            onClick={() => setSessionSearch("")}
            aria-label={isEnglish ? "Clear search" : "Hapus pencarian"}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X size={12} />
          </button>
        )}
      </div>

      {/* FOLDER / CATEGORY TABS */}
      <div>
        <div className="mb-1 flex items-center justify-between px-1 text-[11px] font-semibold text-muted-foreground">
          <span>{isEnglish ? "FOLDERS" : "FOLDER SESI"}</span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {CODE_CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex shrink-0 items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-medium transition ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground hover:bg-accent hover:text-foreground border-border"
                }`}
              >
                <span>{isEnglish ? cat.labelEn : cat.labelId}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* PROJECTS LIST */}
      <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-xs">
        {filteredSessions.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground">
            <p>{isEnglish ? "No projects found." : "Belum ada proyek di folder ini."}</p>
            <button
              type="button"
              onClick={() => handleCreateNewProject(selectedCategory === "all" ? "web" : selectedCategory)}
              className="mt-2 font-medium text-primary hover:underline"
            >
              {isEnglish ? "+ Create new project" : "+ Buat proyek baru"}
            </button>
          </div>
        ) : (
          filteredSessions.map((session) => {
            const isActive = session.id === activeSessionId;
            const isEditing = editingSessionId === session.id;

            return (
              <div
                key={session.id}
                onClick={() => handleSelectSession(session.id)}
                className={`group relative flex items-center justify-between rounded-xl px-3 py-2.5 transition cursor-pointer border ${
                  isActive
                    ? "bg-accent border-primary text-foreground"
                    : "bg-background/70 border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <Code2 size={14} className={`shrink-0 ${isActive ? "text-primary" : "text-muted-foreground"}`} />

                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSaveRename(session.id);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1 flex-1 min-w-0"
                    >
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onBlur={() => handleSaveRename(session.id)}
                        autoFocus
                        className="w-full rounded bg-background px-1.5 py-0.5 text-xs text-foreground outline-none border border-primary"
                      />
                      <button type="submit" aria-label="Simpan" className="text-primary hover:text-foreground">
                        <Check size={12} />
                      </button>
                    </form>
                  ) : (
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium leading-5 text-foreground">
                        {session.title}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {session.project?.files?.length || 0} {isEnglish ? "files" : "file"} / {formatTimeAgo(session.updatedAt, locale)}
                      </p>
                    </div>
                  )}
                </div>

                {/* ACTION BUTTONS (Rename, Change Folder, Delete) */}
                {!isEditing && (
                  <div
                    className={`flex items-center gap-1 shrink-0 ${
                      isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                    } transition`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Category / Folder picker */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setCategoryMenuSessionId(
                            categoryMenuSessionId === session.id ? null : session.id
                          )
                        }
                        aria-label={isEnglish ? "Move to folder" : "Pindah folder"}
                        className="rounded p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition"
                        title={isEnglish ? "Move to folder" : "Pindah folder"}
                      >
                        <Folder size={13} />
                      </button>

                      {categoryMenuSessionId === session.id && (
                        <div className="absolute right-0 top-full z-40 mt-1 w-40 rounded-xl border border-border bg-card p-1 shadow-lg">
                          <div className="px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase">
                            {isEnglish ? "Select Folder" : "Pilih Folder"}
                          </div>
                          {CODE_CATEGORIES.filter((c) => c.id !== "all").map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={(e) => handleChangeCategory(session.id, cat.id as any, e)}
                              className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] text-left text-foreground hover:bg-accent transition"
                            >
                              <Folder size={11} className="shrink-0 text-muted-foreground" />
                              <span className="truncate">{isEnglish ? cat.labelEn : cat.labelId}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Rename */}
                    <button
                      type="button"
                      onClick={(e) => handleStartRename(session, e)}
                      aria-label={isEnglish ? "Rename" : "Ubah nama"}
                      className="rounded p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition"
                      title={isEnglish ? "Rename" : "Ubah nama"}
                    >
                      <Edit3 size={13} />
                    </button>

                    {/* Delete */}
                    <button
                      type="button"
                      onClick={(e) => handleDeleteSession(session.id, e)}
                      aria-label={isEnglish ? "Delete" : "Hapus proyek"}
                      className="rounded p-1.5 text-muted-foreground hover:bg-red-500/15 hover:text-red-500 transition"
                      title={isEnglish ? "Delete" : "Hapus proyek"}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">

        {/* ==========================================
            HEADER
        ========================================== */}

        <div className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card">
                <Code2
                  size={24}
                  className="text-primary"
                />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                  AI Code Builder
                </h1>

                <p className="mt-1 text-sm text-muted-foreground">
                  {isEnglish
                    ? "Build real web projects with AI and preview them instantly."
                    : "Bangun project web dengan AI dan lihat hasilnya secara langsung."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {project && (
                <div className="flex items-center gap-2 rounded-full border border-emerald-600/30 bg-emerald-500/10 px-3 py-2">
                  <CheckCircle2
                    size={15}
                    className="text-emerald-600 dark:text-emerald-400"
                  />

                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    {projectStatus}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setSidebarOpen((prev) => !prev);
                  setMobileSidebarOpen((prev) => !prev);
                }}
                className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition ${
                  sidebarOpen || mobileSidebarOpen
                    ? "border-primary bg-accent text-foreground"
                    : "border-border bg-card text-foreground hover:bg-accent"
                }`}
                title={sidebarOpen ? (isEnglish ? "Hide Projects" : "Sembunyikan Proyek") : (isEnglish ? "Show Projects" : "Daftar Proyek")}
              >
                <PanelLeft size={16} className="text-primary" />
                <span className="hidden sm:inline">{isEnglish ? "Projects" : "Daftar Proyek"}</span>
                <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] text-foreground border border-border">
                  {sessions.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleCreateNewProject()}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground transition hover:opacity-90 active:opacity-80"
                title={isEnglish ? "New Project" : "+ Proyek Baru"}
              >
                <Plus size={16} />
                <span>{isEnglish ? "New Project" : "+ Proyek Baru"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* ==========================================
            MAIN LAYOUT: SIDEBAR + CONTENT
        ========================================== */}

        <div className="relative flex gap-6 overflow-hidden items-start">
          {/* DESKTOP SIDEBAR */}
          {sidebarOpen && (
            <aside className="hidden md:flex w-72 lg:w-80 shrink-0 flex-col rounded-2xl border border-border bg-sidebar overflow-hidden min-h-[640px] max-h-[820px] transition-all duration-200">
              {renderSidebarContent()}
            </aside>
          )}

          {/* MOBILE DRAWER OVERLAY */}
          {mobileSidebarOpen && (
            <div
              className="fixed inset-0 z-50 flex md:hidden bg-black/75"
              onClick={() => setMobileSidebarOpen(false)}
            >
              <div
                className="w-80 max-w-[85vw] h-full flex flex-col bg-sidebar border-r border-border shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                {renderSidebarContent()}
              </div>
            </div>
          )}

          <div className="grid flex-1 gap-6 lg:grid-cols-[380px_minmax(0,1fr)] min-w-0">

          {/* ========================================
              INPUT PANEL
          ======================================== */}

          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">

            {/* INPUT HEADER */}

            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-secondary">
                <Terminal
                  size={20}
                  className="text-primary"
                />
              </div>

              <div>
                <h2 className="font-semibold text-foreground">
                  {isEnglish
                    ? "Build with AI"
                    : "Bangun dengan AI"}
                </h2>

                <p className="text-xs text-muted-foreground">
                  {isEnglish
                    ? "Describe the project you want to create."
                    : "Jelaskan project yang ingin kamu buat."}
                </p>
              </div>
            </div>

            {/* CODEX MODE SELECTOR */}
            <div className="mb-5">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {isEnglish ? "Codex Engine Mode" : "Mode Kemampuan AI"}
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-xl border border-border bg-secondary p-1.5">
                <button
                  type="button"
                  onClick={() => setMode("web")}
                  className={`flex min-h-[44px] flex-col items-center justify-center gap-1.5 rounded-lg py-2 px-1 text-center transition ${
                    mode === "web"
                      ? "bg-card text-foreground border border-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-card/60 border border-transparent"
                  }`}
                >
                  <Globe size={18} className={mode === "web" ? "text-primary" : "text-muted-foreground"} />
                  <span className="text-xs font-medium leading-none">
                    {isEnglish ? "Web & Fullstack App" : "Web & Aplikasi Modern"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("software")}
                  className={`flex min-h-[44px] flex-col items-center justify-center gap-1.5 rounded-lg py-2 px-1 text-center transition ${
                    mode === "software"
                      ? "bg-card text-foreground border border-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-card/60 border border-transparent"
                  }`}
                >
                  <Terminal size={18} className={mode === "software" ? "text-primary" : "text-muted-foreground"} />
                  <span className="text-xs font-medium leading-none">
                    {isEnglish ? "Software & Backend" : "Software & Backend"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("fix")}
                  className={`flex min-h-[44px] flex-col items-center justify-center gap-1.5 rounded-lg py-2 px-1 text-center transition ${
                    mode === "fix"
                      ? "bg-card text-foreground border border-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-card/60 border border-transparent"
                  }`}
                >
                  <Wrench size={18} className={mode === "fix" ? "text-primary" : "text-muted-foreground"} />
                  <span className="text-xs font-medium leading-none">
                    {isEnglish ? "Fix Code / Debug" : "Perbaiki Error / Debug"}
                  </span>
                </button>
              </div>
            </div>

            {/* QUICK PRESET CHIPS */}
            <div className="mb-4">
              <label className="mb-1.5 block text-[11px] font-semibold text-muted-foreground">
                {isEnglish ? "Starter Templates" : "Inspirasi Template Proyek"}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {mode === "web" && [
                  isEnglish ? "Enterprise SaaS Analytics Dashboard + Live SVG Charts" : "Dashboard SaaS Enterprise + Analitik Interaktif & Grafik SVG",
                  isEnglish ? "Fullstack E-Commerce Storefront + Cart Drawer & Modal" : "Toko Online Modern + Keranjang Belanja & Modal Checkout",
                  isEnglish ? "Interactive Kanban Board + Drag & Drop + LocalStorage Sync" : "Kanban Board Interaktif + Drag & Drop + Sinkronisasi LocalStorage",
                  isEnglish ? "Real-time Crypto Portfolio Tracker + Dynamic Charts" : "Pelacak Portofolio Saham/Kripto + Grafik Interaktif & Metrik",
                  isEnglish ? "AI Prompt Studio & Model Playground" : "Studio Prompt AI Minimalis & Playground",
                  isEnglish ? "Interactive Medical Booking Portal + Calendar & Filter" : "Portal Reservasi Interaktif + Kalender & Filter Kategori",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPrompt(preset)}
                    className="rounded-lg border border-border bg-secondary px-2.5 py-1.5 text-[11px] text-muted-foreground transition hover:border-primary hover:text-foreground"
                  >
                    + {preset}
                  </button>
                ))}

                {mode === "software" && [
                  isEnglish ? "Python FastAPI Microservice + Pydantic + SQLite + CSV Export" : "Python FastAPI Microservice + Pydantic + SQLite + Ekspor CSV",
                  isEnglish ? "Go High-Concurrency Worker Pool REST API + Channels" : "Golang High-Concurrency Worker Pool REST API + Goroutines",
                  isEnglish ? "Rust Fast Multi-threaded File Indexer + Regex Search" : "Rust Multi-threaded File Indexer Berkecepatan Tinggi",
                  isEnglish ? "C++20 High-Performance Memory-Safe Graph Algorithm + STL" : "C++20 Algoritma Graf Kompleks + Memori Efisien & RAII",
                  isEnglish ? "Java Clean Architecture CRUD + DTO Validation & Service Layer" : "Java Clean Architecture CRUD + Validasi DTO & Service Layer",
                  isEnglish ? "SQL Advanced Database Schema + Indexes, Views & CTE Queries" : "SQL Skema Database Lanjutan + Indeks, Views & Analitik CTE",
                  isEnglish ? "Production Bash Automation Script + Argument Parser & Trap" : "Skrip Otomasi Bash Produksi + Parser Argumen & Error Trap",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPrompt(preset)}
                    className="rounded-lg border border-border bg-secondary px-2.5 py-1.5 text-[11px] text-muted-foreground transition hover:border-primary hover:text-foreground"
                  >
                    + {preset}
                  </button>
                ))}

                {mode === "fix" && [
                  isEnglish ? "Deep static analysis & zero-defect memory leak repair" : "Analisis mendalam & perbaiki kebocoran memori (memory leak)",
                  isEnglish ? "Diagnose async race condition, stale closures & API crash" : "Diagnosa race condition asinkron & penanganan API gagal",
                  isEnglish ? "Fix layout breaking, CSS responsiveness & state reactivity" : "Perbaiki error reactivity state & layout responsif",
                  isEnglish ? "Fix runtime null pointer, boundary errors & undefined trap" : "Perbaiki runtime error, null pointer & boundary trap",
                  isEnglish ? "Optimize O(n²) algorithmic bottleneck to O(n) clean logic" : "Optimalisasi bottleneck O(n²) ke O(n) & arsitektur bersih",
                  isEnglish ? "Security audit & harden input validation against XSS/SQLi" : "Audit keamanan & perkuat validasi input anti-XSS/SQLi",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPrompt(preset)}
                    className="rounded-lg border border-border bg-secondary px-2.5 py-1.5 text-[11px] text-muted-foreground transition hover:border-primary hover:text-foreground"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* PROMPT */}
            <div className="relative">
              <label className="mb-2 block text-sm font-medium text-foreground">
                {mode === "fix"
                  ? isEnglish
                    ? "Paste your broken code or describe the error:"
                    : "Salin kode yang eror atau jelaskan masalahnya:"
                  : mode === "software"
                  ? isEnglish
                    ? "What program, software, or backend do you want to build?"
                    : "Program, backend, atau software apa yang ingin kamu buat?"
                  : isEnglish
                  ? "What web application do you want to build?"
                  : "Aplikasi web apa yang ingin kamu buat?"}
              </label>

              {slashMenuOpen && (
                <AntigravitySlashMenu
                  filter={slashFilter}
                  selectedIndex={slashIndex}
                  onSelect={handleSelectSlashCommand}
                  onClose={() => setSlashMenuOpen(false)}
                />
              )}
              {/* ANTIGRAVITY QUICK ACTION PILLS */}
              <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                <span className="shrink-0 text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                  <Terminal size={12} className="text-primary" />
                  <span>Commands:</span>
                </span>
                {ANTIGRAVITY_SLASH_COMMANDS.map((cmd) => (
                  <button
                    key={cmd.command}
                    type="button"
                    onClick={() => {
                      setPrompt(`${cmd.command} `);
                    }}
                    className="shrink-0 flex items-center gap-1 rounded-full border border-border bg-secondary hover:border-primary px-2.5 py-1 text-[11px] font-medium text-foreground transition"
                    title={cmd.description}
                  >
                    <span className="font-mono text-primary font-bold">{cmd.command}</span>
                    <span className="text-muted-foreground text-[10px] hidden sm:inline">{cmd.label}</span>
                  </button>
                ))}
              </div>

              <textarea
                value={prompt}
                onChange={(event) => {
                  const val = event.target.value;
                  setPrompt(val);
                  if (val.startsWith("/")) {
                    setSlashMenuOpen(true);
                    setSlashFilter(val.slice(1));
                  } else {
                    setSlashMenuOpen(false);
                  }
                }}
                onKeyDown={(event) => {
                  if (slashMenuOpen) {
                    const cleanFilter = slashFilter.toLowerCase().trim();
                    const filtered = ANTIGRAVITY_SLASH_COMMANDS.filter((cmd) => {
                      if (!cleanFilter) return true;
                      return (
                        cmd.command.toLowerCase().includes(cleanFilter) ||
                        cmd.label.toLowerCase().includes(cleanFilter) ||
                        cmd.description.toLowerCase().includes(cleanFilter)
                      );
                    });

                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setSlashIndex((prev) => (prev + 1) % (filtered.length || 1));
                      return;
                    }
                    if (event.key === "ArrowUp") {
                      event.preventDefault();
                      setSlashIndex(
                        (prev) => (prev - 1 + (filtered.length || 1)) % (filtered.length || 1)
                      );
                      return;
                    }
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      if (filtered.length > 0) {
                        const selected = filtered[slashIndex % filtered.length];
                        handleSelectSlashCommand(selected);
                        return;
                      }
                    }
                    if (event.key === "Escape") {
                      event.preventDefault();
                      setSlashMenuOpen(false);
                      return;
                    }
                  }
                }}
                placeholder={
                  mode === "software"
                    ? isEnglish
                      ? "Example: Build a complete Python CLI tool with SQLite database for inventory tracking, featuring CRUD, CSV export, and clear run instructions. (Or ask in C++, Java, Go, Rust, C#, PHP, etc.)..."
                      : "Contoh: Buatkan program Python lengkap dengan database SQLite untuk manajemen stok barang, fitur tambah/edit/hapus/laporan CSV dan petunjuk menjalankannya. (Atau bahasa lain: C++, Java, C#, Go, Rust, PHP, Bash, dll.)..."
                    : mode === "fix"
                    ? isEnglish
                      ? "Example: Paste any broken code, compiler errors, or stack traces here. AI will detect bugs across all languages, explain what broke, and provide 100% fixed, working code..."
                      : "Contoh: Salin kode yang eror, pesan stack trace, atau deskripsi bug bahasa apa saja di sini. AI akan mendiagnosa penyebab eror, memperbaikinya, dan memberikan kode baru yang bersih dan langsung bisa dijalankan..."
                    : isEnglish
                    ? "Example: Build a modern responsive SaaS analytics dashboard with interactive charts, search filters, and persistent data..."
                    : "Contoh: Buatkan website dashboard analitik SaaS modern dan responsif dengan grafik interaktif, filter pencarian, dan data tersimpan..."
                }
                className="min-h-[160px] w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary"
              />
            </div>

            {/* FILE NAME */}
            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                {isEnglish
                  ? "Main File / Entrypoint"
                  : "File Utama / Entrypoint"}
              </label>

              <div className="relative">
                <FileCode2
                  size={18}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />

                <input
                  value={fileName}
                  onChange={(event) =>
                    setFileName(
                      event.target.value
                    )
                  }
                  placeholder="index.html"
                  className="min-h-[42px] w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-xs text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary"
                />
              </div>
            </div>

            {/* EXISTING CODE / BROKEN CODE */}
            <div className={`mt-4 rounded-xl transition p-3 ${
              mode === "fix"
                ? "border-2 border-primary/50 bg-secondary"
                : "border border-border bg-secondary"
            }`}>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                {mode === "fix"
                  ? isEnglish
                    ? "Paste Broken / Error Code Here"
                    : "Tempel Kodingan yang Error / Rusak di Sini"
                  : isEnglish
                  ? "Existing Code / Context (Optional)"
                  : "Kode / Context yang Ada (Opsional)"}
              </label>

              <textarea
                value={codeContext}
                onChange={(event) =>
                  setCodeContext(
                    event.target.value
                  )
                }
                placeholder={
                  mode === "fix"
                    ? isEnglish
                      ? "Paste your broken HTML, CSS, or JS code here. AI will fix syntax, logic, and layout bugs..."
                      : "Tempel kodinganmu yang rusak/error di sini. AI akan menganalisis dan memperbaikinya secara tuntas..."
                    : isEnglish
                    ? "Paste existing code if you want AI to modify or extend it..."
                    : "Tempel kode jika ingin AI memperbaiki atau mengembangkannya..."
                }
                className="min-h-[160px] w-full resize-y rounded-lg border border-border bg-background px-4 py-3 font-mono text-xs leading-6 text-foreground outline-none transition placeholder:font-sans placeholder:text-muted-foreground focus:border-primary"
              />
            </div>

            {/* ERROR */}

            {error && (
              <div className="mt-5 flex gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-700 dark:text-red-300">
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <span>
                  {error}
                </span>
              </div>
            )}

            {/* BUILD BUTTON */}

            {project && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-border bg-secondary px-4 py-3 text-xs leading-5 text-foreground">
                <RefreshCw
                  size={16}
                  className="mt-0.5 shrink-0 text-primary"
                />

                <span>
                  {isEnglish
                    ? "Project exists. Your next prompt will modify the current project instead of starting from scratch."
                    : "Project sudah ada. Prompt berikutnya akan mengubah project yang sekarang, bukan membuat dari nol."}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={
                generateCode
              }
              disabled={
                loading ||
                !prompt.trim()
              }
              className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />

                  <span>
                    {isRegenerate
                      ? isEnglish
                        ? "Regenerating Project..."
                        : "Regenerasi Project..."
                      : isEnglish
                      ? "Building Project..."
                      : "Membangun Project..."}
                  </span>
                </>
              ) : (
                <>
                  {isRegenerate ? (
                    <RefreshCw size={18} />
                  ) : (
                    <Send size={18} />
                  )}

                  <span>
                    {isRegenerate
                      ? isEnglish
                        ? "Regenerate Project"
                        : "Regenerate Project"
                      : isEnglish
                      ? "Build Project"
                      : "Build Project"}
                  </span>
                </>
              )}
            </button>

            {/* PROJECT INFORMATION */}

            {project && (
              <div className="mt-6 rounded-xl border border-border bg-background p-4">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <FolderOpen
                      size={16}
                      className="shrink-0 text-primary"
                    />

                    <span className="truncate text-sm font-semibold text-foreground">
                      {
                        project.projectName
                      }
                    </span>
                  </div>

                  {hasPreview && (
                    <span className="shrink-0 rounded-full border border-emerald-600/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                      LIVE
                    </span>
                  )}
                </div>

                {project.description && (
                  <p className="text-xs leading-5 text-muted-foreground">
                    {
                      project.description
                    }
                  </p>
                )}

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border bg-secondary p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {isEnglish
                        ? "Project Files"
                        : "File Project"}
                    </p>

                    <p className="mt-1 text-lg font-semibold text-foreground">
                      {
                        projectFiles.length
                      }
                    </p>
                  </div>

                  <div className="rounded-lg border border-border bg-secondary p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {isEnglish
                        ? "Preview Files"
                        : "File Preview"}
                    </p>

                    <p className="mt-1 text-lg font-semibold text-primary">
                      {
                        previewFiles.length
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* ========================================
              BUILDER PANEL
          ======================================== */}

          <section
            className={
              previewFullscreen
                ? "fixed inset-4 z-50 flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
                : "min-h-[700px] overflow-hidden rounded-2xl border border-border bg-card"
            }
          >

            {/* ========================================================
                TOP BAR: TABS, RESPONSIVE CONTROLS, ACTIONS
            ======================================================== */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-6 bg-secondary">
              <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground">
                <Terminal size={16} className="shrink-0 text-primary" />
                <span className="truncate max-w-[160px] sm:max-w-[240px]">
                  {project?.projectName || (isEnglish ? "Component Sandbox" : "Sandbox Komponen")}
                </span>
              </div>

              {/* CENTER: MODE TABS */}
              <div className="flex items-center rounded-xl border border-border bg-background p-1">
                <button
                  type="button"
                  onClick={() => setBuilderTab("preview")}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    builderTab === "preview"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                  title="Lihat UI Interaktif Hidup (Full Canvas)"
                >
                  <Eye size={13} />
                  <span>Live Preview</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBuilderTab("code")}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    builderTab === "code"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                  title="Lihat & Edit Source Code"
                >
                  <Code2 size={13} />
                  <span>Code</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBuilderTab("split")}
                  className={`hidden md:flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    builderTab === "split"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                  title="Tampilan Split: Code di Kiri & Live Preview di Kanan"
                >
                  <Columns size={13} />
                  <span>Split Sandbox</span>
                </button>
              </div>

              {/* RIGHT: RESPONSIVE DEVICE TOGGLE & ACTIONS */}
              <div className="flex items-center gap-2">
                {/* DEVICE TOGGLE (DESKTOP, TABLET, MOBILE) */}
                {(builderTab === "preview" || builderTab === "split") && (
                  <div className="hidden sm:flex items-center rounded-xl border border-border bg-background p-0.5">
                    <button
                      type="button"
                      title={isEnglish ? "Desktop View (100%)" : "Layar Desktop (100%)"}
                      aria-label={isEnglish ? "Desktop View" : "Layar Desktop"}
                      onClick={() => setDeviceMode("desktop")}
                      className={`rounded-lg p-1.5 transition ${
                        deviceMode === "desktop"
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Monitor size={14} />
                    </button>
                    <button
                      type="button"
                      title={isEnglish ? "Tablet View (768px)" : "Layar Tablet (768px)"}
                      aria-label={isEnglish ? "Tablet View" : "Layar Tablet"}
                      onClick={() => setDeviceMode("tablet")}
                      className={`rounded-lg p-1.5 transition ${
                        deviceMode === "tablet"
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Tablet size={14} />
                    </button>
                    <button
                      type="button"
                      title={isEnglish ? "Mobile View (380px)" : "Layar HP (380px)"}
                      aria-label={isEnglish ? "Mobile View" : "Layar HP"}
                      onClick={() => setDeviceMode("mobile")}
                      className={`rounded-lg p-1.5 transition ${
                        deviceMode === "mobile"
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Smartphone size={14} />
                    </button>
                  </div>
                )}

                {project && (
                  <>
                    {/* 1-CLICK COPY HTML / TAILWIND */}
                    <button
                      type="button"
                      onClick={copyHtmlCode}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-accent"
                      title={isEnglish ? "Copy HTML & Tailwind Code" : "Salin Kode HTML & Tailwind"}
                    >
                      {copied ? (
                        <>
                          <Check size={13} className="text-emerald-600 dark:text-emerald-400" />
                          <span className="hidden sm:inline">Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} />
                          <span className="hidden sm:inline">Copy HTML</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={refreshPreview}
                      disabled={!hasPreview}
                      aria-label="Refresh Preview"
                      className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                      title="Refresh Preview"
                    >
                      <RefreshCw size={13} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setExportModalOpen(true)}
                      disabled={project.files.length === 0}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                      title="Universal Multi-Platform App Exporter (Android APK, Windows, Linux, Web)"
                    >
                      <Zap size={13} />
                      <span>Export App</span>
                      <span className="rounded bg-black/20 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                        APK / PC
                      </span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  disabled={!project}
                  aria-label="Fullscreen"
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                  title="Fullscreen"
                >
                  {previewFullscreen ? <X size={14} /> : <Maximize2 size={14} />}
                </button>
              </div>
            </div>

            {/* ========================================================
                BUILDER CONTENT: DYNAMIC VIEW (PREVIEW / CODE / SPLIT)
            ======================================================== */}

            {/* CASE 1: FULL LIVE PREVIEW TAB */}
            {builderTab === "preview" && (
              <div className="relative flex-1 min-h-[640px] flex flex-col bg-background overflow-hidden p-3 sm:p-5">
                {loading ? (
                  <div className="flex h-full min-h-[580px] flex-col items-center justify-center text-center">
                    <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary border border-border">
                      <Loader2 size={32} className="animate-spin text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">
                      {isRegenerate
                        ? (isEnglish ? "Regenerating component..." : "Sedang meregenerasi komponen...")
                        : (isEnglish ? "Building live component..." : "Sedang membangun komponen interaktif...")}
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                      {isEnglish
                        ? "AI is assembling HTML, Tailwind CSS, and scripts for the live preview."
                        : "AI sedang meracik HTML, Tailwind CSS, dan skrip untuk Live Preview."}
                    </p>
                  </div>
                ) : hasPreview ? (
                  <div className="flex-1 flex items-center justify-center min-h-[580px] w-full">
                    {/* PHONE FRAME (MOBILE VIEW) */}
                    {deviceMode === "mobile" ? (
                      <div className="relative w-[380px] max-w-full h-[620px] rounded-[36px] border-[8px] border-border bg-card shadow-xl overflow-hidden flex flex-col">
                        <div className="w-full h-6 bg-secondary flex items-center justify-center shrink-0 border-b border-border">
                          <div className="h-1.5 w-16 bg-muted-foreground/40 rounded-full" />
                        </div>
                        <iframe
                          key={previewKey}
                          title={project?.projectName || "AI Code Preview"}
                          srcDoc={previewHtml}
                          sandbox="allow-scripts allow-modals allow-same-origin allow-forms allow-pointer-lock"
                          allow="autoplay; fullscreen; pointer-lock"
                          className="flex-1 w-full border-0 bg-white"
                        />
                      </div>
                    ) : deviceMode === "tablet" ? (
                      /* TABLET FRAME */
                      <div className="relative w-[768px] max-w-full h-[620px] rounded-2xl border-[6px] border-border bg-card shadow-xl overflow-hidden flex flex-col">
                        <iframe
                          key={previewKey}
                          title={project?.projectName || "AI Code Preview"}
                          srcDoc={previewHtml}
                          sandbox="allow-scripts allow-modals allow-same-origin allow-forms allow-pointer-lock"
                          allow="autoplay; fullscreen; pointer-lock"
                          className="flex-1 w-full border-0 bg-white"
                        />
                      </div>
                    ) : (
                      /* DESKTOP VIEW (100% CANVAS) */
                      <div className="w-full h-[620px] rounded-2xl border border-border bg-white shadow-lg overflow-hidden">
                        <iframe
                          key={previewKey}
                          title={project?.projectName || "AI Code Preview"}
                          srcDoc={previewHtml}
                          sandbox="allow-scripts allow-modals allow-same-origin allow-forms allow-pointer-lock"
                          allow="autoplay; fullscreen; pointer-lock"
                          className="h-full w-full border-0"
                        />
                      </div>
                    )}
                  </div>
                ) : project ? (
                  <div className="flex h-full min-h-[580px] flex-col items-center justify-center p-6 text-center">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary border border-border text-primary">
                      <Terminal size={32} />
                    </div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary border border-border text-foreground text-xs font-medium mb-3">
                      <Terminal size={13} className="text-primary" />
                      <span>{isEnglish ? "Software / CLI Project Ready" : "Program / Skrip Siap Digunakan"}</span>
                    </div>
                    <h3 className="text-xl font-bold text-foreground">
                      {project.projectName || (isEnglish ? "Program Generated" : "Program Berhasil Dibuat")}
                    </h3>
                    <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
                      {isEnglish
                        ? "This project is built for backend / terminal execution. Open the Code tab to inspect source files, edit live, or copy execution commands."
                        : "Proyek ini dirancang untuk dieksekusi di Terminal / Konsol. Buka tab Code untuk memeriksa seluruh file kode, mengedit langsung, atau menyalin petunjuk eksekusi."}
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setBuilderTab("code")}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl bg-primary hover:opacity-90 px-4 py-2.5 text-xs font-semibold text-primary-foreground transition"
                      >
                        <FileCode2 size={15} />
                        <span>{isEnglish ? "View & Edit Code" : "Buka Tab Kode & File"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={copySelectedFile}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-card hover:bg-accent px-4 py-2.5 text-xs font-semibold text-foreground transition"
                      >
                        {copied ? <Check size={14} className="text-emerald-600 dark:text-emerald-400" /> : <Copy size={14} />}
                        <span>{copied ? (isEnglish ? "Copied" : "Tersalin") : (isEnglish ? "Copy Code" : "Salin Kode")}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full min-h-[580px] flex-col items-center justify-center text-center">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary border border-border">
                      <Eye size={30} className="text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">
                      Live Component Sandbox
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                      {isEnglish
                        ? "Enter a prompt or select a mode above to build apps, write scripts in any language, or fix broken code."
                        : "Ketik prompt atau pilih mode di atas untuk membangun web, skrip bahasa apa saja, atau perbaiki kode eror."}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* CASE 2: SOURCE CODE VIEW TAB */}
            {builderTab === "code" && (
              <div className="grid min-h-[640px] flex-1 lg:grid-cols-[230px_minmax(0,1fr)]">
                {/* FILE EXPLORER */}
                <aside className="border-b border-border bg-secondary lg:border-b-0 lg:border-r">
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <div className="flex items-center gap-2">
                      <FolderOpen size={15} className="text-primary" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {isEnglish ? "Project Files" : "File Project"}
                      </span>
                    </div>
                    {project && (
                      <span className="text-[10px] text-foreground font-semibold px-2 py-0.5 rounded bg-card border border-border">
                        {projectFiles.length} file
                      </span>
                    )}
                  </div>

                  <div className="max-h-[220px] overflow-y-auto p-2 lg:max-h-[600px] space-y-1">
                    {projectFiles.map((file) => {
                      const active = selectedFile?.path === file.path;
                      return (
                        <button
                          key={file.path}
                          type="button"
                          onClick={() => handleSelectFile(file)}
                          className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                            active
                              ? "bg-card text-foreground font-semibold border border-primary"
                              : "text-muted-foreground hover:bg-card/60 hover:text-foreground border border-transparent"
                          }`}
                        >
                          <FileCode2 size={14} className="shrink-0" />
                          <span className="truncate">{file.path}</span>
                        </button>
                      );
                    })}

                    {!project && (
                      <div className="px-3 py-4 text-xs leading-5 text-muted-foreground">
                        {isEnglish ? "Generated files will appear here." : "File hasil AI akan muncul di sini."}
                      </div>
                    )}
                  </div>
                </aside>

                {/* CODE VIEWER / LIVE EDITOR */}
                <div className="flex flex-col min-h-0 bg-background">
                  <div className="flex items-center justify-between border-b border-border px-4 py-3 bg-secondary">
                    <div className="flex min-w-0 items-center gap-2">
                      <Code2 size={15} className="shrink-0 text-primary" />
                      <span className="truncate text-xs font-semibold text-foreground">
                        {selectedFile?.path || "Source Code"}
                      </span>
                      {isEditing && (
                        <span className="rounded bg-primary/15 text-primary border border-primary/30 text-[10px] px-1.5 py-0.5 font-semibold">
                          Editing
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {selectedFile && !isEditing && (
                        <button
                          type="button"
                          onClick={startEditing}
                          className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-accent"
                        >
                          <Pencil size={13} />
                          <span>Edit</span>
                        </button>
                      )}

                      {selectedFile && isEditing && (
                        <>
                          <button
                            type="button"
                            onClick={cancelEditing}
                            className="flex min-h-[36px] items-center gap-1 rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-accent"
                          >
                            <Undo2 size={13} />
                            <span>Batal</span>
                          </button>

                          <button
                            type="button"
                            onClick={saveFileChanges}
                            disabled={!editorDirty}
                            className="flex min-h-[36px] items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-40"
                          >
                            <Zap size={13} />
                            <span>Update Preview</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={copySelectedFile}
                        disabled={!selectedFile}
                        className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-accent disabled:opacity-40"
                      >
                        {copied ? <Check size={13} className="text-emerald-600 dark:text-emerald-400" /> : <Copy size={13} />}
                        <span>{copied ? "Tersalin" : "Salin"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-6 text-foreground">
                    {selectedFile ? (
                      isEditing ? (
                        <textarea
                          value={editingContent}
                          onChange={(e) => {
                            setEditingContent(e.target.value);
                            setEditorDirty(e.target.value !== selectedFile.content);
                          }}
                          spellCheck={false}
                          wrap="off"
                          autoFocus
                          className="h-full min-h-[540px] w-full resize-none border-0 bg-transparent p-0 font-mono text-xs leading-6 text-foreground outline-none focus:ring-0"
                        />
                      ) : (
                        <pre className="whitespace-pre-wrap break-words">{selectedFile.content}</pre>
                      )
                    ) : (
                      <div className="flex h-full items-center justify-center text-center text-xs text-muted-foreground">
                        {isEnglish ? "Select a file to inspect its code." : "Pilih file untuk melihat kodenya."}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* CASE 3: SPLIT SANDBOX TAB (CODE ON LEFT, LIVE PREVIEW ON RIGHT) */}
            {builderTab === "split" && (
              <div className="grid min-h-[640px] flex-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border">
                {/* LEFT: CODE VIEW & EDITOR */}
                <div className="flex flex-col min-h-0 bg-background">
                  {/* File Selector Pills */}
                  <div className="flex items-center gap-1 overflow-x-auto border-b border-border p-2 bg-secondary">
                    {projectFiles.map((file) => (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => handleSelectFile(file)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                          selectedFile?.path === file.path
                            ? "bg-card text-foreground border border-primary"
                            : "text-muted-foreground hover:bg-card/60 hover:text-foreground border border-transparent"
                        }`}
                      >
                        {file.path}
                      </button>
                    ))}
                    {selectedFile && isEditing && (
                      <button
                        type="button"
                        onClick={saveFileChanges}
                        disabled={!editorDirty}
                        className="ml-auto flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground hover:opacity-90"
                      >
                        <Zap size={12} />
                        <span>Run</span>
                      </button>
                    )}
                  </div>

                  <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-6 text-foreground">
                    {selectedFile ? (
                      isEditing ? (
                        <textarea
                          value={editingContent}
                          onChange={(e) => {
                            setEditingContent(e.target.value);
                            setEditorDirty(e.target.value !== selectedFile.content);
                          }}
                          spellCheck={false}
                          wrap="off"
                          className="h-full min-h-[540px] w-full resize-none border-0 bg-transparent p-0 font-mono text-xs leading-6 text-foreground outline-none"
                        />
                      ) : (
                        <div
                          onClick={startEditing}
                          className="cursor-pointer"
                          title="Klik untuk mengedit kode ini live"
                        >
                          <pre className="whitespace-pre-wrap break-words">{selectedFile.content}</pre>
                        </div>
                      )
                    ) : null}
                  </div>
                </div>

                {/* RIGHT: LIVE INTERACTIVE PREVIEW */}
                <div className="flex flex-col min-h-0 bg-background p-3 sm:p-4">
                  {hasPreview ? (
                    <div className="w-full h-full min-h-[560px] rounded-xl border border-border bg-white overflow-hidden shadow-sm">
                      <iframe
                        key={previewKey}
                        title={project?.projectName || "AI Code Preview"}
                        srcDoc={previewHtml}
                        sandbox="allow-scripts allow-modals allow-same-origin allow-forms allow-pointer-lock"
                        allow="autoplay; fullscreen; pointer-lock"
                        className="h-full w-full border-0"
                      />
                    </div>
                  ) : (
                    <div className="flex h-full items-center justify-center text-center text-xs text-muted-foreground">
                      Live Preview akan muncul di sini.
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
      </div>


      {/* ==========================================
          UNIVERSAL MULTI-PLATFORM APP EXPORTER MODAL
      ========================================== */}
      {exportModalOpen && project && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Universal App Exporter"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75"
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-4 bg-secondary">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-background border border-border text-primary">
                  <Zap size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                    Universal App Exporter
                    <span className="rounded-full bg-background px-2 py-0.5 text-[10px] font-semibold text-foreground border border-border">
                      Multi-Platform
                    </span>
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Ekspor "{project.projectName}" langsung jadi aplikasi siap pakai tanpa koding ulang.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                aria-label="Tutup"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body: 4 Platform Cards */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3">

              {/* CARD 1: ANDROID APK (.apk) */}
              <div className="group rounded-xl border border-border bg-background p-4 transition hover:border-primary">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary border border-border text-primary">
                      <Smartphone size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-foreground">Android Mobile App (.apk)</h4>
                        <span className="rounded bg-emerald-500/10 border border-emerald-600/30 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                          Bisa Kirim via WA
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                        File installer .apk asli. Bisa langsung dikirim lewat WhatsApp, di-install di HP Android siapa saja, dan berjalan 100% offline dengan ikon di home screen.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadProject("apk")}
                    disabled={Boolean(exportingFormat)}
                    className="shrink-0 flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-primary hover:opacity-90 text-primary-foreground font-semibold px-4 py-2.5 text-xs transition disabled:opacity-50"
                  >
                    {exportingFormat === "apk" ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Mengemas APK...</span>
                      </>
                    ) : (
                      <>
                        <Download size={14} />
                        <span>Download .APK</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* CARD 2: WINDOWS DESKTOP APP (.zip dengan .exe) */}
              <div className="group rounded-xl border border-border bg-background p-4 transition hover:border-primary">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary border border-border text-foreground">
                      <Monitor size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-foreground">Windows Desktop App (.exe Standalone)</h4>
                        <span className="rounded bg-secondary border border-border px-1.5 py-0.5 text-[10px] font-semibold text-foreground">
                          File .exe Siap Klik
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                        Paket aplikasi desktop lengkap dengan file executable <span className="font-semibold text-foreground">[nama-app].exe</span> asli. Cukup klik ganda file .exe untuk langsung membuka aplikasi di jendela desktop tanpa konsol/CMD!
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadProject("windows")}
                    disabled={Boolean(exportingFormat)}
                    className="shrink-0 flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-border bg-secondary hover:bg-accent text-foreground font-semibold px-4 py-2.5 text-xs transition disabled:opacity-50"
                  >
                    {exportingFormat === "windows" ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Mengemas Windows...</span>
                      </>
                    ) : (
                      <>
                        <Download size={14} />
                        <span>Download Windows (.EXE)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* CARD 3: LINUX DESKTOP APP (.zip) */}
              <div className="group rounded-xl border border-border bg-background p-4 transition hover:border-primary">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary border border-border text-foreground">
                      <Terminal size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-foreground">Linux Desktop App (.sh / .desktop)</h4>
                        <span className="rounded bg-secondary border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Ubuntu / Debian / Arch
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                        Paket aplikasi mandiri untuk Linux dengan skrip peluncur &apos;run.sh&apos; otomatis dan shortcut menu &apos;.desktop&apos; terintegrasi.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadProject("linux")}
                    disabled={Boolean(exportingFormat)}
                    className="shrink-0 flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-border bg-secondary hover:bg-accent text-foreground font-semibold px-4 py-2.5 text-xs transition disabled:opacity-50"
                  >
                    {exportingFormat === "linux" ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Mengemas Linux...</span>
                      </>
                    ) : (
                      <>
                        <Download size={14} />
                        <span>Download Linux</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* CARD 4: WEB STANDALONE & FULL SOURCE CODE */}
              <div className="group rounded-xl border border-border bg-background p-4 transition hover:border-primary">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary border border-border text-foreground">
                      <Globe size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-foreground">Web Standalone & Source Code</h4>
                        <span className="rounded bg-secondary border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          HTML & ZIP
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                        Unduh 1 file HTML mandiri tanpa server, atau unduh seluruh kode sumber proyek dalam file ZIP.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => downloadProject("single-html")}
                      disabled={Boolean(exportingFormat)}
                      className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary hover:bg-accent text-foreground font-medium px-3 py-2 text-xs transition disabled:opacity-50"
                      title="Unduh 1 File HTML Mandiri"
                    >
                      {exportingFormat === "single-html" ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Download size={13} />
                      )}
                      <span>Single HTML</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadProject("zip")}
                      disabled={Boolean(exportingFormat)}
                      className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary hover:bg-accent text-foreground font-medium px-3 py-2 text-xs transition disabled:opacity-50"
                      title="Unduh Source Code ZIP"
                    >
                      {exportingFormat === "zip" ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Download size={13} />
                      )}
                      <span>Source ZIP</span>
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="border-t border-border px-5 py-3 bg-secondary flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-medium">
                <CheckCircle2 size={13} /> Siap di-install & 100% offline
              </span>
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="font-medium text-foreground hover:underline transition"
              >
                Tutup
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ==========================================
          FULLSCREEN BACKDROP
      ========================================== */}

      {previewFullscreen && (
        <div
          className="fixed inset-0 z-40 bg-black/75"
          onClick={
            toggleFullscreen
          }
          aria-hidden="true"
        />
      )}
    </main>
  );
}