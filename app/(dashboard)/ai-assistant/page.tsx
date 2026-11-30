"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useLanguage } from "@/components/shared/language-provider";
import {
  Paperclip,
  Send,
  X,
  FileText,
  Image as ImageIcon,
  Camera,
  Link2,
  ChevronDown,
  Check,
  Mic,
  Volume2,
  VolumeX,
  Plus,
  Download,
  Code2,
  Globe,
  Eye,
  Copy,
  PanelLeft,
  Trash2,
  Edit3,
  Search,
  Folder,
  MessageSquare,
  Gamepad2,
  Lightbulb,
  Film,
  Palette,
  Bot,
  Settings,
  LogOut,
  Loader2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { AntigravitySlashMenu } from "@/components/antigravity/antigravity-slash-menu";
import { AntigravityMessageContent } from "@/components/antigravity/antigravity-message-content";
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
  speakNaturalVoice,
  stopNaturalVoice,
} from "@/lib/natural-voice";
import {
  VoiceModeOverlay,
  type VoiceModeStatus,
  type VoiceTone,
} from "@/components/voice/voice-mode-overlay";
import { ChatCanvas, type CanvasArtifact } from "@/components/chat/chat-canvas";
import { toast } from "sonner";
import {
  exportChatToPdf,
  exportChatToDocx,
  copyChatForNotion,
  downloadChatForNotion,
} from "@/lib/chat-exporter";
import {
  compressImageFile,
  createThumbnailDataUrl,
} from "@/lib/image-compression";

import {
  AI_MODELS,
  AUTO_MODEL,
  DEFAULT_AI_MODEL,
  type AIModelId,
} from "@/lib/ai-models";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  fileName?: string;
  imagePreview?: string;
  isAgent?: boolean;
  sources?: Array<{ title: string; url: string; domain?: string }>;
  agentData?: {
    taskId?: string;
    status?: string;
    stepsTaken?: number;
    toolsUsed?: string[];
    subtasks?: Array<{ id: string; title: string; status: string; subagentRole?: string }>;
    verificationEvidence?: any;
    logs?: any[];
  };
};

export type ChatCategory = "all" | "school" | "coding" | "casual" | "general";

export type ChatSession = {
  id: string;
  title: string;
  category: "school" | "coding" | "casual" | "general";
  createdAt: number;
  updatedAt: number;
  messages: Message[];
};

export const CHAT_CATEGORIES: {
  id: ChatCategory;
  labelId: string;
  labelEn: string;
  badgeColor: string;
}[] = [
  { id: "all", labelId: "Semua", labelEn: "All", badgeColor: "bg-secondary text-foreground border-border" },
  { id: "school", labelId: "Belajar", labelEn: "Study", badgeColor: "bg-secondary text-foreground border-border" },
  { id: "coding", labelId: "Coding", labelEn: "Coding", badgeColor: "bg-secondary text-foreground border-border" },
  { id: "casual", labelId: "Santai", labelEn: "Casual", badgeColor: "bg-secondary text-foreground border-border" },
  { id: "general", labelId: "Umum", labelEn: "General", badgeColor: "bg-secondary text-foreground border-border" },
];

const SESSIONS_STORAGE_KEY = "dna_ai_assistant_sessions_v1";

function createNewSession(
  category: "school" | "coding" | "casual" | "general" = "general",
  isEn = false
): ChatSession {
  return {
    id: "session-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7),
    title: isEn ? "New Chat" : "Chat Baru",
    category,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [],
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

type ModelOption = {
  id: AIModelId;
  name: string;
  description: string;
};

const MODEL_OPTIONS: ModelOption[] = [
  {
    id: AUTO_MODEL,
    name: "Auto (Rekomendasi)",
    description:
      "Otomatis beralih model jika kuota habis atau sibuk",
  },
  ...AI_MODELS.map((model) => ({
    id: model.id,
    name: model.name,
    description:
      "Model Gemini yang dikonfigurasi untuk AI Asisten",
  })),
];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}
function formatResetTime(resetAt: string) {
  const date = new Date(resetAt);

  if (Number.isNaN(date.getTime())) {
    return "waktu reset tidak diketahui";
  }

  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date) + " WIB"
  );
}

function buildConversationContext(messages: Message[]) {
  const recentMessages = messages.slice(-20);

  const lines = recentMessages.map((message) => {
    const role =
      message.role === "user"
        ? "User"
        : "Assistant";

    const attachment =
      message.fileName
        ? ` [Lampiran: ${message.fileName}]`
        : "";

    return `${role}${attachment}: ${message.content}`;
  });

  const context = lines.join("\n\n");

  if (context.length <= 12000) {
    return context;
  }

  return context.slice(-12000);
}

export default function Page() {
  const { data: authSession } = useSession();
  const { locale } = useLanguage();
  const isEnglish = locale === "en";
  const router = useRouter();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  // DNA AI Agent Mode (hanya aktif eksplisit untuk perintah /goal atau /orchestrate)
  const [isAgentMode, setIsAgentMode] = useState<boolean>(false);
  const [activeTaskId, setActiveTaskId] = useState<string>("");

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageUrlOpen, setImageUrlOpen] = useState(false);

  const [selectedModel, setSelectedModel] =
    useState<AIModelId>(DEFAULT_AI_MODEL);
  const [modelMenuOpen, setModelMenuOpen] =
    useState(false);
  const [toolMenuOpen, setToolMenuOpen] =
    useState(false);
  const [webSearchEnabled, setWebSearchEnabled] =
    useState(false);
  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);

  // Antigravity Agentic Slash Commands State
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [slashFilter, setSlashFilter] = useState("");
  const [slashIndex, setSlashIndex] = useState(0);

  function handleSelectSlashCommand(command: SlashCommand) {
    setInput(`${command.command} `);
    setSlashMenuOpen(false);
  }



  useEffect(() => {
    const checkMobileOrTablet = () => {
      if (typeof window === "undefined") return;
      const ua = navigator.userAgent || "";
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Tablet/i.test(ua);
      const isSmallScreen = window.innerWidth < 1024;
      const isTouch = navigator.maxTouchPoints > 0;
      setIsMobileOrTablet(isMobileUA || (isTouch && isSmallScreen) || isSmallScreen);
    };
    checkMobileOrTablet();
    window.addEventListener("resize", checkMobileOrTablet);
    return () => window.removeEventListener("resize", checkMobileOrTablet);
  }, []);

  // Multi-Chat & Folder Sessions States
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<ChatCategory>("all");
  const [sessionSearch, setSessionSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [categoryMenuSessionId, setCategoryMenuSessionId] = useState<string | null>(null);
  const isInitialLoadRef = useRef(true);

  // 1. Inisialisasi daftar chat dari LocalStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
      if (raw) {
        const parsed: ChatSession[] = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);
          setActiveSessionId(parsed[0].id);
          setMessages(parsed[0].messages || []);
          isInitialLoadRef.current = false;
          return;
        }
      }
    } catch (e) {
      console.error("Error loading chat sessions:", e);
    }
    const defaultSession = createNewSession("general", locale === "en");
    setSessions([defaultSession]);
    setActiveSessionId(defaultSession.id);
    setMessages([]);
    isInitialLoadRef.current = false;
  }, []);

  // 2. Sinkronkan perubahan pesan ke session yang aktif dan LocalStorage
  useEffect(() => {
    if (isInitialLoadRef.current || !activeSessionId) return;

    setSessions((prev) => {
      let changed = false;
      const updated = prev.map((s) => {
        if (s.id === activeSessionId) {
          let newTitle = s.title;
          const defaultTitles = ["Chat Baru", "New Chat"];
          if (defaultTitles.includes(s.title) && messages.length > 0) {
            const firstUserMsg = messages.find((m) => m.role === "user");
            if (firstUserMsg && firstUserMsg.content) {
              const clean = firstUserMsg.content.replace(/[\n\r]/g, " ").trim();
              newTitle = clean.slice(0, 32).trim() + (clean.length > 32 ? "..." : "");
            }
          }
          changed = true;
          return {
            ...s,
            title: newTitle,
            messages,
            updatedAt: Date.now(),
          };
        }
        return s;
      });

      if (changed) {
        try {
          localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updated));
        } catch {}
      }
      return updated;
    });
  }, [messages, activeSessionId]);

  function handleSelectSession(targetId: string) {
    if (targetId === activeSessionId) {
      setMobileSidebarOpen(false);
      return;
    }
    const target = sessions.find((s) => s.id === targetId);
    if (!target) return;
    stopAiSpeaking();
    setActiveSessionId(targetId);
    setMessages(target.messages || []);
    setInput("");
    setFile(null);
    setImageUrl("");
    setMobileSidebarOpen(false);
  }

  function handleCreateNewChat(category?: "school" | "coding" | "casual" | "general") {
    stopAiSpeaking();
    const cat = category || (selectedCategory === "all" ? "general" : selectedCategory);
    const fresh = createNewSession(cat, isEnglish);
    setSessions((prev) => {
      const next = [fresh, ...prev];
      try {
        localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setActiveSessionId(fresh.id);
    setMessages([]);
    setInput("");
    setFile(null);
    setImageUrl("");
    setMobileSidebarOpen(false);
  }

  function handleDeleteSession(targetId: string, e?: React.MouseEvent) {
    e?.stopPropagation();
    stopAiSpeaking();
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== targetId);
      if (remaining.length === 0) {
        const fresh = createNewSession("general", isEnglish);
        remaining.push(fresh);
        setActiveSessionId(fresh.id);
        setMessages([]);
      } else if (activeSessionId === targetId) {
        setActiveSessionId(remaining[0].id);
        setMessages(remaining[0].messages || []);
      }
      try {
        localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(remaining));
      } catch {}
      return remaining;
    });
  }

  function handleStartRename(session: ChatSession, e?: React.MouseEvent) {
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
        localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setEditingSessionId(null);
  }

  function handleChangeCategory(targetId: string, newCat: "school" | "coding" | "casual" | "general", e?: React.MouseEvent) {
    e?.stopPropagation();
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === targetId ? { ...s, category: newCat } : s));
      try {
        localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setCategoryMenuSessionId(null);
  }

  const currentSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const activeCategoryMeta = CHAT_CATEGORIES.find((c) => c.id === currentSession?.category) || CHAT_CATEGORIES[4];

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const matchCategory = selectedCategory === "all" || s.category === selectedCategory;
      const matchSearch =
        !sessionSearch.trim() ||
        s.title.toLowerCase().includes(sessionSearch.toLowerCase().trim());
      return matchCategory && matchSearch;
    });
  }, [sessions, selectedCategory, sessionSearch]);

  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [canInstall, setCanInstall] =
    useState(false);
  const [isInstalled, setIsInstalled] =
    useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef =
    useRef<MediaStream | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // ChatGPT-Style Voice Mode States
  const [voiceOverlayOpen, setVoiceOverlayOpen] = useState(false);
  const [voiceModeStatus, setVoiceModeStatus] =
    useState<VoiceModeStatus>("idle");
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [isVoicePaused, setIsVoicePaused] = useState(false);
  const [latestVoiceReply, setLatestVoiceReply] = useState("");
  const [voiceTone, setVoiceTone] = useState<VoiceTone>("id-casual");

  // Interactive Live Canvas Artifacts State
  const [canvasArtifact, setCanvasArtifact] = useState<CanvasArtifact | null>(null);
  const [isCanvasOpen, setIsCanvasOpen] = useState(false);

  // Instant Export States
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportingMessageId, setExportingMessageId] = useState<number | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<number | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const isRecordingRef = useRef(false);
  const isVoicePausedRef = useRef(false);
  const voiceOverlayOpenRef = useRef(false);
  const hasSpokenRef = useRef(false);
  const lastSpeechTimeRef = useRef(0);
  const recordingStartTimeRef = useRef(0);

  const mediaRecorderRef =
    useRef<MediaRecorder | null>(null);
  const audioChunksRef =
    useRef<Blob[]>([]);
  const audioPlayerRef =
    useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    voiceOverlayOpenRef.current = voiceOverlayOpen;
  }, [voiceOverlayOpen]);

  useEffect(() => {
    isVoicePausedRef.current = isVoicePaused;
  }, [isVoicePaused]);

  const ui = {
    title: "DNA AI Assistant",
    subtitle: isEnglish
      ? "Chat, coding, web research, and document analysis."
      : "Obrolan AI, coding, riset web, dan analisis dokumen.",
    camera: isEnglish ? "Camera" : "Kamera",
    cameraDescription: isEnglish
      ? "Take a photo to ask AI"
      : "Ambil foto untuk dikirim ke AI",
    cancel: isEnglish ? "Cancel" : "Batal",
    takePhoto: isEnglish ? "Take photo" : "Ambil foto",
    upload: isEnglish ? "Attach" : "Lampirkan",
    photoLink: isEnglish ? "Photo Link" : "Link Foto",
    cameraDesktopNote: isEnglish
      ? "Desktop sends image files or URLs. Camera capture works directly on phones."
      : "Desktop mengirim file atau URL gambar. Kamera aktif langsung di perangkat seluler.",
    placeholder: isEnglish ? "Write a question or /slash command..." : "Tulis pertanyaan atau perintah /slash...",
    heroTitle: isEnglish ? "What would you like to work on?" : "Apa yang ingin kamu kerjakan?",
    heroDescription: isEnglish
      ? "Ask anything, enable Web search for live answers, or pick a /slash mode below."
      : "Ajukan pertanyaan, aktifkan akses Web untuk jawaban terkini, atau pilih mode /slash.",
    techTitle: "AI Tech Assistant",
    techDescription: isEnglish
      ? "Debug code and solve technology problems."
      : "Debug kode dan bantu masalah teknologi.",
    imagePromptTitle: "Image Prompt",
    imagePromptDescription: isEnglish
      ? "Create image prompts to match your needs."
      : "Buat prompt gambar sesuai kebutuhan.",
    documentTitle: isEnglish ? "AI Document" : "Dokumen AI",
    documentDescription: isEnglish
      ? "Analyze and work with various documents."
      : "Analisis dan olah berbagai dokumen.",
    ocrTranslatorTitle: isEnglish
      ? "Text Recognition & Translator"
      : "Pengenal Teks & Penerjemah",
    ocrTranslatorDescription: isEnglish
      ? "Read text from images and translate it."
      : "Baca teks dari gambar dan terjemahkan.",
    speaking: isEnglish ? "AI is speaking..." : "AI sedang berbicara...",
    attach: isEnglish ? "Attach" : "Lampirkan",
    askAnything: isEnglish ? "Ask anything..." : "Tanyakan apa saja...",
    aiNoAnswer: isEnglish ? "AI did not provide an answer." : "AI tidak memberikan jawaban.",
    sendPhoto: isEnglish ? "Sending photo..." : "Mengirim foto...",
    sentPhotoAlt: isEnglish ? "Sent photo" : "Foto yang dikirim",
    startRecording: isEnglish ? "Start recording" : "Mulai rekaman",
    stopRecording: isEnglish ? "Stop recording" : "Hentikan rekaman",
    voiceMessage: isEnglish ? "Voice message" : "Pesan suara",
    voiceProcessingError: isEnglish
      ? "Failed to process voice."
      : "Gagal memproses suara.",
    aiNoVoice: isEnglish
      ? "AI did not generate audio."
      : "AI tidak menghasilkan suara.",
    aiSpeakingStatus: isEnglish
      ? "AI is speaking..."
      : "AI sedang berbicara...",
    voiceFinishedTitle: isEnglish ? "AI Voice finished" : "AI Voice selesai",
    voiceFinishedMessage: isEnglish
      ? "The AI answer was successfully generated and played."
      : "Jawaban AI berhasil dibuat dan diputar.",
    voiceAudioFailed: isEnglish
      ? "AI voice could not be played."
      : "Suara AI gagal diputar.",
    voiceBlocked: isEnglish
      ? "AI voice was blocked by the browser. Tap the screen and try again."
      : "Suara AI diblokir browser. Ketuk layar lalu ulangi.",
    voiceGeneralError: isEnglish
      ? "Failed to process AI voice."
      : "Gagal memproses suara AI.",
    aiFinishedTitle: isEnglish ? "AI Assistant finished" : "AI Asisten selesai",
    aiFinishedMessage: isEnglish
      ? "The request was processed and the answer is ready."
      : "Permintaan berhasil diproses dan jawaban AI sudah tersedia.",
    aiGeneralError: isEnglish
      ? "An error occurred while processing the request."
      : "Terjadi kesalahan saat memproses permintaan.",
    cameraUnsupported: isEnglish
      ? "This browser does not support camera access."
      : "Browser ini tidak mendukung akses kamera.",
    micUnsupported: isEnglish
      ? "This browser does not support microphone access."
      : "Browser ini tidak mendukung mikrofon.",
    micDenied: isEnglish
      ? "Microphone access is blocked by Windows or your browser. Allow microphone permissions and try again."
      : "Akses mikrofon diblokir oleh Windows atau browser. Aktifkan izin mikrofon lalu coba lagi.",
    micNotFound: isEnglish
      ? "No microphone found on this device. Connect a microphone and try again."
      : "Mikrofon tidak ditemukan pada perangkat ini. Sambungkan mikrofon lalu coba lagi.",
    micBusy: isEnglish
      ? "The microphone is currently in use by another app. Close the other app and try again."
      : "Mikrofon sedang digunakan aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.",
    cameraDenied: isEnglish
      ? "Camera permission was denied. Allow camera access for this site and try again."
      : "Izin kamera ditolak. Izinkan akses kamera untuk situs ini lalu coba lagi.",
    cameraNotFound: isEnglish
      ? "No camera was found on this device."
      : "Kamera tidak ditemukan pada perangkat ini.",
    cameraBusy: isEnglish
      ? "The camera is being used by another application."
      : "Kamera sedang digunakan aplikasi lain.",
    cameraSecurity: isEnglish
      ? "Camera access is blocked by browser security settings."
      : "Akses kamera diblokir oleh browser atau pengaturan keamanan.",
    cameraGeneric: isEnglish
      ? "Could not access the camera."
      : "Tidak dapat mengakses kamera.",
    quotaMessage: isEnglish
      ? "AI usage limit reached.\n\nPlease try again after"
      : "Batas penggunaan AI sedang tercapai.\n\nSilakan coba lagi setelah",
    voiceFeature: isEnglish ? "AI Assistant" : "AI Asisten",
    tools: isEnglish ? "Tools" : "Fitur",
    cameraTool: isEnglish ? "Camera" : "Kamera",
    attachTool: isEnglish ? "Attach" : "Lampirkan",
    designTool: isEnglish ? "AI Design" : "Desain AI",
    animationTool: isEnglish ? "AI Animation" : "Animasi AI",
    installApp: isEnglish
      ? "Install DNA AI"
      : "Install DNA AI",
  };

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(display-mode: standalone)"
    );

    const checkInstalled = () => {
      const standalone =
        mediaQuery.matches ||
        (
          window.navigator as Navigator & {
            standalone?: boolean;
          }
        ).standalone === true;

      setIsInstalled(standalone);

      if (standalone) {
        setCanInstall(false);
      }
    };

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();

      const installEvent =
        event as BeforeInstallPromptEvent;

      setInstallPrompt(installEvent);

      if (!mediaQuery.matches) {
        setCanInstall(true);
      }
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setCanInstall(false);
      setInstallPrompt(null);
    };

    checkInstalled();

    window.addEventListener(
      "beforeinstallprompt",
      handleBeforeInstallPrompt
    );

    window.addEventListener(
      "appinstalled",
      handleAppInstalled
    );

    mediaQuery.addEventListener(
      "change",
      checkInstalled
    );

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );

      window.removeEventListener(
        "appinstalled",
        handleAppInstalled
      );

      mediaQuery.removeEventListener(
        "change",
        checkInstalled
      );
    };
  }, []);

  async function handleInstall() {
    if (!installPrompt) {
      return;
    }

    await installPrompt.prompt();

    const result =
      await installPrompt.userChoice;

    if (result.outcome === "accepted") {
      setInstallPrompt(null);
      setCanInstall(false);
      setIsInstalled(true);
    }
  }

  async function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile =
      event.target.files?.[0] || null;

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (selectedFile.type.startsWith("image/")) {
      try {
        const optimized = await compressImageFile(selectedFile);
        setFile(optimized);
        return;
      } catch {
        setFile(selectedFile);
        return;
      }
    }

    setFile(selectedFile);
  }

  function removeFile() {
    setFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function openCamera() {
    try {
      setCameraLoading(true);

      if (
        typeof window === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        throw new Error(
          ui.cameraUnsupported
        );
      }

      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: {
              ideal: "environment",
            },
            width: {
              ideal: 1920,
            },
            height: {
              ideal: 1080,
            },
          },
          audio: false,
        });

      cameraStreamRef.current = stream;
      setCameraOpen(true);
    } catch (error) {
      console.error(
        "CAMERA ERROR:",
        error
      );

      const errorName =
        error instanceof DOMException
          ? error.name
          : "";

      let message =
        error instanceof Error
          ? error.message
          : ui.cameraGeneric;

      if (errorName === "NotAllowedError") {
        message =
          ui.cameraDenied;
      } else if (errorName === "NotFoundError") {
        message =
          ui.cameraNotFound;
      } else if (errorName === "NotReadableError") {
        message =
          ui.cameraBusy;
      } else if (errorName === "SecurityError") {
        message =
          ui.cameraSecurity;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          content: message,
        },
      ]);
    } finally {
      setCameraLoading(false);
    }
  }

  function closeCamera() {
    if (cameraStreamRef.current) {
      cameraStreamRef.current
        .getTracks()
        .forEach((track) => track.stop());

      cameraStreamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraOpen(false);
  }

  function capturePhoto() {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (
      video.readyState <
      HTMLMediaElement.HAVE_CURRENT_DATA
    ) {
      return;
    }

    const canvas =
      document.createElement("canvas");

    canvas.width =
      video.videoWidth || 1280;

    canvas.height =
      video.videoHeight || 720;

    const context =
      canvas.getContext("2d");

    if (!context) {
      return;
    }

    context.drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return;
        }

        const photo = new File(
          [blob],
          `kamera-${Date.now()}.jpg`,
          {
            type: "image/jpeg",
          }
        );

        setFile(photo);

        closeCamera();
      },
      "image/jpeg",
      0.92
    );
  }

  useEffect(() => {
    if (!cameraOpen) {
      return;
    }

    const video = videoRef.current;
    const stream = cameraStreamRef.current;

    if (!video || !stream) {
      return;
    }

    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;

    const startVideo = async () => {
      try {
        await video.play();
      } catch (error) {
        console.error(
          "VIDEO PLAY ERROR:",
          error
        );
      }
    };

    startVideo();

    return () => {
      video.pause();
      video.srcObject = null;
    };
  }, [cameraOpen]);

  useEffect(() => {
    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current
          .getTracks()
          .forEach((track) =>
            track.stop()
          );

        cameraStreamRef.current = null;
      }
    };
  }, []);

  function cleanupAudioVisualizer() {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setVoiceLevel(0);
  }

  function stopAiSpeaking() {
    const player = audioPlayerRef.current;

    if (player) {
      player.pause();
      player.currentTime = 0;
      audioPlayerRef.current = null;
    }

    stopNaturalVoice();
    setIsSpeaking(false);
  }

  function speakWithNaturalEngine(text: string) {
    if (voiceOverlayOpenRef.current) {
      setVoiceModeStatus("speaking");
    }

    speakNaturalVoice({
      text,
      locale: locale === "en" ? "en" : "id",
      onStart: () => {
        setIsSpeaking(true);
        if (voiceOverlayOpenRef.current) {
          setVoiceModeStatus("speaking");
        }
      },
      onEnd: () => {
        setIsSpeaking(false);
        if (voiceOverlayOpenRef.current && !isVoicePausedRef.current) {
          // Percakapan terus-menerus tanpa henti ala ChatGPT
          setTimeout(() => {
            if (voiceOverlayOpenRef.current && !isVoicePausedRef.current) {
              void startVoiceRecording();
            }
          }, 350);
        } else if (voiceOverlayOpenRef.current) {
          setVoiceModeStatus("idle");
        }
      },
      onError: () => {
        setIsSpeaking(false);
        if (voiceOverlayOpenRef.current && !isVoicePausedRef.current) {
          setTimeout(() => {
            if (voiceOverlayOpenRef.current && !isVoicePausedRef.current) {
              void startVoiceRecording();
            }
          }, 400);
        } else if (voiceOverlayOpenRef.current) {
          setVoiceModeStatus("idle");
        }
      },
    });
  }

  function playAiVoice(base64Audio?: string | null, rawText?: string) {
    stopAiSpeaking();

    // 1. Coba putar audio WAV dari server jika tersedia
    if (base64Audio) {
      try {
        const audio = new Audio(
          `data:audio/wav;base64,${base64Audio}`
        );

        audio.volume = 1;

        audio.onplay = () => {
          setIsSpeaking(true);
          if (voiceOverlayOpenRef.current) {
            setVoiceModeStatus("speaking");
          }
        };

        audio.onended = () => {
          setIsSpeaking(false);
          audioPlayerRef.current = null;
          if (voiceOverlayOpenRef.current && !isVoicePausedRef.current) {
            setTimeout(() => {
              if (voiceOverlayOpenRef.current && !isVoicePausedRef.current) {
                void startVoiceRecording();
              }
            }, 350);
          } else if (voiceOverlayOpenRef.current) {
            setVoiceModeStatus("idle");
          }
        };

        audio.onerror = () => {
          setIsSpeaking(false);
          audioPlayerRef.current = null;
          if (rawText) {
            speakWithNaturalEngine(rawText);
          }
        };

        audioPlayerRef.current = audio;

        void audio.play().catch(() => {
          setIsSpeaking(false);
          audioPlayerRef.current = null;
          if (rawText) {
            speakWithNaturalEngine(rawText);
          }
        });

        return;
      } catch {
        // Fallback ke Natural Voice Engine
      }
    }

    // 2. Gunakan Natural Voice Engine (100% Free & Alami)
    if (rawText) {
      speakWithNaturalEngine(rawText);
    }
  }

  async function startVoiceRecording() {
    if (loading || isRecordingRef.current) {
      return;
    }

    stopAiSpeaking();

    try {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        throw new Error(
          ui.micUnsupported
        );
      }

      const stream =
        await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

      // Hubungkan ke Web Audio API Analyser untuk gelembung dinamis & deteksi keheningan (silence detection)
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          if (audioCtx.state === "suspended") {
            await audioCtx.resume();
          }

          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.5;

          const source = audioCtx.createMediaStreamSource(stream);
          source.connect(analyser);

          audioContextRef.current = audioCtx;
          analyserRef.current = analyser;

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          hasSpokenRef.current = false;
          lastSpeechTimeRef.current = 0;
          recordingStartTimeRef.current = Date.now();

          const checkAudioActivity = () => {
            if (!isRecordingRef.current) return;

            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
              sum += dataArray[i];
            }
            const average = sum / dataArray.length;
            const normalizedLevel = Math.min(100, Math.round((average / 128) * 100));
            setVoiceLevel(normalizedLevel);

            const now = Date.now();
            const SILENCE_THRESHOLD = 12; // Level threshold suara
            const SILENCE_DURATION = 1100; // 1.1 detik keheningan = respons cepat tanpa jeda panjang
            const MIN_SPEECH_DURATION = 700; // Minimal 700ms bicara agar responsif dan akurat

            if (average > SILENCE_THRESHOLD) {
              if (!hasSpokenRef.current && now - recordingStartTimeRef.current > 300) {
                hasSpokenRef.current = true;
              }
              lastSpeechTimeRef.current = now;
            } else if (hasSpokenRef.current && lastSpeechTimeRef.current > 0) {
              const silenceElapsed = now - lastSpeechTimeRef.current;
              const totalElapsed = now - recordingStartTimeRef.current;
              if (silenceElapsed >= SILENCE_DURATION && totalElapsed >= MIN_SPEECH_DURATION) {
                // Pengguna telah selesai berbicara! Otomatis kirim tanpa harus tekan kirim
                stopVoiceRecording();
                return;
              }
            }

            animFrameRef.current = requestAnimationFrame(checkAudioActivity);
          };

          animFrameRef.current = requestAnimationFrame(checkAudioActivity);
        }
      } catch (audioErr) {
        console.warn("AudioContext visualization not available:", audioErr);
      }

      const mimeTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ];

      const supportedMimeType =
        mimeTypes.find((type) =>
          MediaRecorder.isTypeSupported(type)
        ) ?? "";

      const recorder = supportedMimeType
        ? new MediaRecorder(
            stream,
            {
              mimeType:
                supportedMimeType,
            }
          )
        : new MediaRecorder(stream);

      audioChunksRef.current = [];

      recorder.ondataavailable = (
        event
      ) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(
            event.data
          );
        }
      };

      recorder.onstop = async () => {
        cleanupAudioVisualizer();

        stream
          .getTracks()
          .forEach((track) =>
            track.stop()
          );

        const mimeType =
          recorder.mimeType ||
          "audio/webm";

        const blob = new Blob(
          audioChunksRef.current,
          {
            type: mimeType,
          }
        );

        audioChunksRef.current = [];
        mediaRecorderRef.current = null;
        setIsRecording(false);
        isRecordingRef.current = false;

        if (!blob.size) {
          setLoading(false);
          if (voiceOverlayOpenRef.current) {
            setVoiceModeStatus("idle");
          }
          return;
        }

        const extension =
          mimeType.includes("ogg")
            ? "ogg"
            : mimeType.includes("mp4")
              ? "mp4"
              : "webm";

        const voiceFile = new File(
          [blob],
          `voice-${Date.now()}.${extension}`,
          {
            type: mimeType,
          }
        );

        await sendVoiceMessage(
          voiceFile
        );
      };

      mediaRecorderRef.current =
        recorder;

      recorder.start();

      setIsRecording(true);
      isRecordingRef.current = true;
      if (voiceOverlayOpenRef.current) {
        setVoiceModeStatus("listening");
      }
    } catch (error) {
      cleanupAudioVisualizer();
      console.error(
        "VOICE RECORDING ERROR:",
        error
      );

      setIsRecording(false);
      isRecordingRef.current = false;
      if (voiceOverlayOpenRef.current) {
        setVoiceModeStatus("idle");
      }

      const errorName =
        error instanceof DOMException
          ? error.name
          : "";

      const rawMsg =
        error instanceof Error
          ? error.message.toLowerCase()
          : "";

      let contentMsg =
        error instanceof Error
          ? error.message
          : "Mikrofon tidak dapat digunakan.";

      if (
        errorName === "NotAllowedError" ||
        errorName === "PermissionDeniedError" ||
        rawMsg.includes("permission") ||
        rawMsg.includes("denied")
      ) {
        contentMsg = ui.micDenied;
      } else if (
        errorName === "NotFoundError" ||
        rawMsg.includes("not found")
      ) {
        contentMsg = ui.micNotFound;
      } else if (
        errorName === "NotReadableError" ||
        rawMsg.includes("busy") ||
        rawMsg.includes("in use")
      ) {
        contentMsg = ui.micBusy;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          content: contentMsg,
        },
      ]);
    }
  }

  function stopVoiceRecording() {
    const recorder =
      mediaRecorderRef.current;

    if (!recorder) {
      return;
    }

    if (recorder.state === "recording") {
      recorder.stop();
    }
  }

  function handleOpenVoiceMode() {
    setVoiceOverlayOpen(true);
    setIsVoicePaused(false);
    isVoicePausedRef.current = false;
    setVoiceModeStatus("listening");
    setLatestVoiceReply("");
    stopAiSpeaking();

    // Beri jeda sejenak untuk transisi UI lalu aktifkan mikrofon
    setTimeout(() => {
      void startVoiceRecording();
    }, 200);
  }

  function handleCloseVoiceMode() {
    setVoiceOverlayOpen(false);
    setIsVoicePaused(false);
    isVoicePausedRef.current = false;
    setVoiceModeStatus("idle");
    stopVoiceRecording();
    stopAiSpeaking();
    cleanupAudioVisualizer();
  }

  function handleTogglePauseVoice() {
    if (isVoicePaused) {
      setIsVoicePaused(false);
      isVoicePausedRef.current = false;
      setVoiceModeStatus("listening");
      void startVoiceRecording();
    } else {
      setIsVoicePaused(true);
      isVoicePausedRef.current = true;
      setVoiceModeStatus("paused");
      stopVoiceRecording();
      stopAiSpeaking();
      cleanupAudioVisualizer();
    }
  }

  function handleSendNowVoice() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      stopVoiceRecording();
    }
  }

  async function sendVoiceMessage(
    voiceFile: File
  ) {
    requestNotificationPermission().catch(() => {});
    setLoading(true);
    if (voiceOverlayOpenRef.current) {
      setVoiceModeStatus("thinking");
    }

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        role: "user",
        content: ui.voiceMessage,
      },
    ]);

    try {
      const formData =
        new FormData();

      const conversationContext =
        buildConversationContext(messages);

      formData.append(
        "message",
        ""
      );

      formData.append(
        "conversation",
        conversationContext
      );

      formData.append(
        "voice",
        voiceFile
      );

      formData.append(
        "model",
        selectedModel
      );

      formData.append(
        "locale",
        locale
      );

      formData.append(
        "webSearch",
        String(webSearchEnabled)
      );

      formData.append(
        "voiceTone",
        voiceTone
      );

      const response =
        await fetch(
          "/api/ai-assistant",
          {
            method: "POST",
            body: formData,
          }
        );

      let data: any = null;
      const rawText = await response.text();
      try {
        data = JSON.parse(rawText);
      } catch {
        if (
          response.status === 413 ||
          rawText.toLowerCase().includes("too large") ||
          rawText.toLowerCase().includes("request entity")
        ) {
          throw new Error(
            ui.voiceProcessingError
          );
        }
        throw new Error(
          rawText.slice(0, 180) || ui.voiceProcessingError
        );
      }

      if (!response.ok) {
        if (
          response.status === 429 &&
          data?.quota?.exhausted
        ) {
          const retryAt =
            data.quota.retryAt;

          const retryText = retryAt
            ? formatResetTime(retryAt)
            : "beberapa saat lagi";

          setMessages((prev) => [
            ...prev,
            {
              id: Date.now() + 1,
              role: "assistant",
              content:
                `Batas penggunaan AI sedang tercapai.\n\n` +
                `Silakan coba lagi setelah ${retryText}.`,
            },
          ]);

          if (voiceOverlayOpenRef.current) {
            setVoiceModeStatus("idle");
          }
          return;
        }

        throw new Error(
          data.error ||
            ui.voiceProcessingError
        );
      }

      const aiReplyText =
        data.result || ui.aiNoAnswer;

      setLatestVoiceReply(aiReplyText);
      if (voiceOverlayOpenRef.current) {
        setVoiceModeStatus("speaking");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: aiReplyText,
          sources: data.sources || [],
        },
      ]);

      playAiVoice(data.audio, aiReplyText);

      addNotification({
        feature:
          data.feature ||
          "AI Asisten",
        title:
          ui.voiceFinishedTitle,
        message:
          ui.voiceFinishedMessage,
        type: "success",
        result:
          data.result || "",
      });

      // Kirim notifikasi HP jika pengguna sedang membuka game atau aplikasi lain
      if (typeof document !== "undefined" && document.hidden) {
        const previewText =
          data.result && typeof data.result === "string"
            ? data.result.replace(/[#*`_]/g, "").slice(0, 100) + "..."
            : "Jawaban suara AI untuk tugas Anda sudah siap. Ketuk untuk membuka kembali.";

        sendBackgroundNotification({
          title: "DNA AI - Jawaban Suara Siap! 🎙️",
          body: previewText,
          url: "/ai-assistant",
          tag: "dna-ai-voice-done",
        }).catch(() => {});
      }
    } catch (error) {
      console.error(
        "AI VOICE ERROR:",
        error
      );

      if (voiceOverlayOpenRef.current) {
        setVoiceModeStatus("idle");
      }

      if (typeof document !== "undefined" && document.hidden) {
        sendBackgroundNotification({
          title: "DNA AI - Pemberitahuan",
          body: "Terjadi kendala saat memproses pesan suara AI. Ketuk untuk memeriksa.",
          url: "/ai-assistant",
          tag: "dna-ai-voice-error",
        }).catch(() => {});
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 2,
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : ui.voiceGeneralError,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    return () => {
      stopAiSpeaking();
      cleanupAudioVisualizer();

      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !==
          "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  async function sendMessage(
    overrideText?: string | React.MouseEvent | unknown
  ) {
    const text = (typeof overrideText === "string" ? overrideText : input).trim();

    const currentImageUrl = imageUrl.trim();

    if (!text && !file && !currentImageUrl) {
      return;
    }

    setSlashMenuOpen(false);

    // Minta izin notifikasi HP agar siap mengirim pemberitahuan saat user buka aplikasi lain
    requestNotificationPermission().catch(() => {});

    const currentFile = file;

    const imagePreview =
      currentFile &&
      currentFile.type.startsWith("image/")
        ? URL.createObjectURL(currentFile)
        : undefined;

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      content:
        text || ui.sendPhoto,
      fileName:
        currentFile?.name ||
        (currentImageUrl
          ? currentImageUrl
          : undefined),
      imagePreview,
    };

    setMessages((prev) => [
      ...prev,
      userMessage,
    ]);

    if (typeof overrideText !== "string") {
      setInput("");
    }
    setLoading(true);

    try {
      const formData =
        new FormData();

      const conversationContext =
        buildConversationContext([
          ...messages,
          userMessage,
        ]);

      formData.append(
        "message",
        text
      );

      formData.append(
        "conversation",
        conversationContext
      );

      let thumbnailDataUrl = "";
      if (currentFile) {
        let fileToSend = currentFile;
        if (currentFile.type.startsWith("image/")) {
          try {
            thumbnailDataUrl = await createThumbnailDataUrl(currentFile);
            fileToSend = await compressImageFile(currentFile);
          } catch {
            fileToSend = currentFile;
          }
        }
        formData.append(
          "file",
          fileToSend
        );
        if (thumbnailDataUrl) {
          formData.append(
            "imageThumbnail",
            thumbnailDataUrl
          );
        }
      }

      if (currentImageUrl) {
        formData.append(
          "imageUrl",
          currentImageUrl
        );
      }

      formData.append(
        "model",
        selectedModel
      );

      formData.append(
        "locale",
        locale
      );

      formData.append(
        "webSearch",
        String(webSearchEnabled)
      );

      formData.append(
        "voiceTone",
        voiceTone
      );

      let response: Response;
      const isAutonomousGoal = isAgentMode || text.trim().startsWith("/goal ") || text.trim().startsWith("/orchestrate ");
      let data: any = null;

      if (isAutonomousGoal && !currentFile) {
        const goalQuery = text.trim().startsWith("/goal ") || text.trim().startsWith("/orchestrate ")
          ? text.replace(/^(\/goal|\/orchestrate)\s+/, "").trim()
          : text.trim();

        response = await fetch("/api/antigravity/orchestrate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            goal: goalQuery,
            modelId: selectedModel,
          }),
        });

        if (!response.ok) {
          const errText = await response.text();
          let parsedErr: any = null;
          try {
            parsedErr = JSON.parse(errText);
          } catch {}
          throw new Error(
            parsedErr?.error ||
              errText.slice(0, 200) ||
              (isEnglish ? "Autonomous agent execution error" : "Terjadi kesalahan pada respon agen otonom.")
          );
        }

        // Baca stream SSE (menangani keepalive heartbeat dan payload data: {...})
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let finalData: any = null;

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (trimmed.startsWith("data:")) {
                try {
                  finalData = JSON.parse(trimmed.slice(5).trim());
                } catch (e) {
                  console.warn("SSE json parse error:", e);
                }
              }
            }
          }
          if (buffer.trim().startsWith("data:")) {
            try {
              finalData = JSON.parse(buffer.trim().slice(5).trim());
            } catch {}
          }
        }

        if (finalData) {
          if (!finalData.finalAnswer && finalData.error) {
            throw new Error(finalData.error);
          }
          data = finalData;
          if (finalData.taskId) {
            setActiveTaskId(finalData.taskId);
          }
        } else {
          // Jika stream SSE agen terputus (misal timeout Vercel), fallback otomatis ke /api/ai-assistant
          const cleanBuffer = buffer
            .split("\n")
            .filter((l) => l.trim() && !l.trim().startsWith(":"))
            .join("\n")
            .trim();

          let parsedFallback: any = null;
          if (cleanBuffer) {
            try {
              parsedFallback = JSON.parse(cleanBuffer);
            } catch {}
          }

          if (parsedFallback) {
            data = parsedFallback;
          } else {
            response = await fetch("/api/ai-assistant", {
              method: "POST",
              body: formData,
            });
            const fallbackRaw = await response.text();
            try {
              data = JSON.parse(fallbackRaw);
            } catch {
              throw new Error(
                fallbackRaw.slice(0, 180) ||
                  (isEnglish ? "Invalid response from agent." : "Respon tidak valid dari agen.")
              );
            }
          }
        }
      } else {
        response = await fetch("/api/ai-assistant", {
          method: "POST",
          body: formData,
        });

        const rawText = await response.text();
        try {
          data = JSON.parse(rawText);
        } catch {
          if (
            response.status === 413 ||
            rawText.toLowerCase().includes("too large") ||
            rawText.toLowerCase().includes("request entity")
          ) {
            throw new Error(
              isEnglish
                ? "The uploaded file is too large for the server. DNA AI is automatically optimizing it, please try again."
                : "Ukuran file terlalu besar untuk diproses server. DNA AI mengoptimalkan gambar secara otomatis, silakan coba kirim lagi."
            );
          }
          if (!response.ok) {
            throw new Error(
              rawText.slice(0, 180) ||
                (isEnglish
                  ? "Server responded with an error."
                  : "Terjadi kesalahan respon dari server.")
            );
          }
        }
      }

      if (!response.ok) {
        if (
          response.status === 429 &&
          data?.quota?.exhausted
        ) {
          const retryAt =
            data.quota.retryAt;

          const retryText = retryAt
            ? formatResetTime(retryAt)
            : "beberapa saat lagi";

          const quotaMessage: Message = {
            id: Date.now() + 1,
            role: "assistant",
            content:
              `Batas penggunaan AI sedang tercapai.\n\n` +
              `Silakan coba lagi setelah ${retryText}.`,
          };

          setMessages((prev) => [
            ...prev,
            quotaMessage,
          ]);

          return;
        }

        throw new Error(
          data.error ||
            (isEnglish
              ? "An error occurred while contacting AI."
              : "Terjadi kesalahan saat menghubungi AI.")
        );
      }

      const assistantMessage: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content:
          data.finalAnswer ||
          data.result ||
          ui.aiNoAnswer,
        sources: data.sources || [],
        isAgent: Boolean(isAutonomousGoal && (data.stepsTaken || data.toolsUsed || data.taskId)),
        agentData: isAutonomousGoal && (data.stepsTaken || data.toolsUsed || data.taskId) ? {
          taskId: data.taskId,
          status: data.status,
          stepsTaken: data.stepsTaken,
          toolsUsed: data.toolsUsed,
          subtasks: data.subtasks,
          verificationEvidence: data.verificationEvidence,
          logs: data.logs,
        } : undefined,
      };

      setMessages((prev) => [
        ...prev,
        assistantMessage,
      ]);

      if (typeof window !== "undefined" && data?.history?.id) {
        try {
          const historyChat = [
            {
              role: "user" as const,
              content: text || (isEnglish ? "Sent a photo" : "Foto yang dikirim"),
              image: thumbnailDataUrl || (currentFile && currentFile.type.startsWith("image/") ? imagePreview : undefined),
            },
            {
              role: "assistant" as const,
              content: data.result || ui.aiNoAnswer,
            },
          ];
          window.localStorage.setItem(
            `dna-ai-history-conversation:${data.history.id}`,
            JSON.stringify(historyChat)
          );
        } catch (storageErr) {
          console.warn("History localStorage cache warning:", storageErr);
        }
      }

      addNotification({
        feature:
          data.feature ||
          "AI Asisten",
        title:
          ui.aiFinishedTitle,
        message:
          ui.aiFinishedMessage,
        type: "success",
        result:
          data.result || "",
      });

      // Kirim notifikasi HP jika pengguna sedang membuka game atau aplikasi lain
      if (typeof document !== "undefined" && document.hidden) {
        const previewText =
          data.result && typeof data.result === "string"
            ? data.result.replace(/[#*`_]/g, "").slice(0, 100) + "..."
            : "Jawaban AI untuk tugas Anda sudah siap. Ketuk untuk melihat hasilnya.";

        sendBackgroundNotification({
          title: "DNA AI - Tugas Selesai",
          body: previewText,
          url: "/ai-assistant",
          tag: "dna-ai-task-done",
        }).catch(() => {});
      }

      setFile(null);
      setImageUrl("");
      setImageUrlOpen(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      console.error(
        "AI ASSISTANT ERROR:",
        error
      );

      if (typeof document !== "undefined" && document.hidden) {
        sendBackgroundNotification({
          title: "DNA AI - Pemberitahuan",
          body: "Terjadi kendala saat memproses jawaban AI. Ketuk untuk memeriksa.",
          url: "/ai-assistant",
          tag: "dna-ai-task-error",
        }).catch(() => {});
      }

      const errorMessage: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content:
          error instanceof Error
            ? error.message
            : ui.aiGeneralError,
      };

      setMessages((prev) => [
        ...prev,
        errorMessage,
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) {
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

    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      sendMessage();
    }
  }

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col space-y-3 p-3.5 text-sidebar-foreground">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <MessageSquare size={17} className="text-primary" aria-hidden="true" />
          <span className="text-sm font-bold tracking-tight text-sidebar-foreground">
            {isEnglish ? "Conversations" : "Daftar Obrolan"}
          </span>
          <span className="rounded-sm border border-border bg-card px-1.5 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
            {sessions.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            setMobileSidebarOpen(false);
          }}
          className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground md:hidden"
          aria-label={isEnglish ? "Close sidebar" : "Tutup daftar obrolan"}
        >
          <X size={18} />
        </button>
      </div>

      {/* New Chat Button */}
      <button
        type="button"
        onClick={() => handleCreateNewChat()}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-95"
      >
        <Plus size={16} aria-hidden="true" />
        <span>{isEnglish ? "New Chat" : "Chat Baru"}</span>
      </button>

      {/* Search Sessions */}
      <div className="relative">
        <Search
          size={14}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="text"
          value={sessionSearch}
          onChange={(e) => setSessionSearch(e.target.value)}
          aria-label={isEnglish ? "Search conversations" : "Cari obrolan"}
          placeholder={isEnglish ? "Search chats..." : "Cari obrolan..."}
          className="min-h-[40px] w-full rounded-md border border-border bg-input pl-9 pr-8 py-1.5 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
        />
        {sessionSearch && (
          <button
            type="button"
            onClick={() => setSessionSearch("")}
            aria-label={isEnglish ? "Clear search" : "Hapus pencarian"}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
        {CHAT_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-[36px] shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                isActive
                  ? "border-primary bg-primary text-primary-foreground font-semibold"
                  : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {isEnglish ? cat.labelEn : cat.labelId}
            </button>
          );
        })}
      </div>

      {/* Sessions List */}
      <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5 text-xs">
        {filteredSessions.length === 0 ? (
          <div className="rounded-md border border-border bg-card p-4 text-center text-muted-foreground">
            <p>{isEnglish ? "No chats in this category." : "Belum ada obrolan di kategori ini."}</p>
            <button
              type="button"
              onClick={() => handleCreateNewChat(selectedCategory === "all" ? "general" : selectedCategory)}
              className="mt-2 font-semibold text-primary hover:underline"
            >
              {isEnglish ? "Start a new chat" : "Mulai chat baru"}
            </button>
          </div>
        ) : (
          filteredSessions.map((session) => {
            const isActive = session.id === activeSessionId;
            const isEditing = editingSessionId === session.id;

            return (
              <div
                key={session.id}
                className={`group flex items-center justify-between gap-1 rounded-md border px-2.5 py-2 transition ${
                  isActive
                    ? "border-primary bg-secondary text-foreground"
                    : "border-border bg-card text-card-foreground hover:bg-accent"
                }`}
              >
                {isEditing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveRename(session.id);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-1"
                  >
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onBlur={() => handleSaveRename(session.id)}
                      autoFocus
                      className="min-h-[34px] w-full rounded-sm border border-primary bg-input px-2 py-0.5 text-xs text-foreground outline-none"
                    />
                    <button
                      type="submit"
                      aria-label={isEnglish ? "Save title" : "Simpan judul"}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-primary hover:bg-accent"
                    >
                      <Check size={14} />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSelectSession(session.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-xs font-semibold text-foreground">
                      {session.title || (isEnglish ? "New Chat" : "Chat Baru")}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {session.messages?.length || 0} {isEnglish ? "messages" : "pesan"} · {formatTimeAgo(session.updatedAt, locale)}
                    </p>
                  </button>
                )}

                {!isEditing && (
                  <div className="flex shrink-0 items-center gap-0.5">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setCategoryMenuSessionId(
                            categoryMenuSessionId === session.id ? null : session.id
                          )
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
                        title={isEnglish ? "Move folder" : "Pindah kategori"}
                        aria-label={isEnglish ? "Move folder" : "Pindah kategori"}
                      >
                        <Folder size={13} />
                      </button>

                      {categoryMenuSessionId === session.id && (
                        <div className="absolute right-0 top-full z-40 mt-1 w-36 rounded-md border border-border bg-card p-1 shadow-xl">
                          {CHAT_CATEGORIES.filter((c) => c.id !== "all").map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={(e) => handleChangeCategory(session.id, cat.id as any, e)}
                              className="flex min-h-[34px] w-full items-center rounded-sm px-2.5 py-1 text-left text-xs text-card-foreground hover:bg-accent"
                            >
                              <span className="truncate">{isEnglish ? cat.labelEn : cat.labelId}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleStartRename(session, e)}
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
                      title={isEnglish ? "Rename" : "Ubah nama"}
                      aria-label={isEnglish ? "Rename" : "Ubah nama"}
                    >
                      <Edit3 size={13} />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleDeleteSession(session.id, e)}
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground transition hover:bg-accent hover:text-primary"
                      title={isEnglish ? "Delete" : "Hapus chat"}
                      aria-label={isEnglish ? "Delete" : "Hapus chat"}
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

      {/* Sidebar Account & Footer */}
      <div className="shrink-0 space-y-2 border-t border-sidebar-border pt-3 text-xs">
        {authSession?.user?.email && (
          <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-card px-2.5 py-2">
            <div className="min-w-0">
              <p className="truncate font-semibold text-card-foreground">
                {authSession.user.name || "Akun Gmail"}
              </p>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {authSession.user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-border bg-secondary text-foreground hover:bg-accent"
              title={isEnglish ? "Switch Gmail account" : "Ganti akun Gmail"}
              aria-label={isEnglish ? "Switch Gmail account" : "Ganti akun Gmail"}
            >
              <LogOut size={14} />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-1 text-muted-foreground">
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="flex min-h-[40px] items-center gap-2 rounded-md px-2 py-1.5 text-foreground transition hover:bg-accent"
          >
            <Image src="/logo-dna.png" alt="DNA" width={16} height={16} className="object-contain" />
            <span className="font-semibold">Menu Tools</span>
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => router.push("/download")}
              className="flex min-h-[40px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-foreground transition hover:bg-accent"
              title={isEnglish ? "Download App" : "Unduh Aplikasi"}
            >
              <Download size={14} />
              <span>{isEnglish ? "App" : "Unduh"}</span>
            </button>
            <button
              type="button"
              onClick={() => router.push("/settings")}
              className="flex h-10 w-10 items-center justify-center rounded-md text-foreground transition hover:bg-accent"
              title={isEnglish ? "Account Settings" : "Pengaturan Akun"}
              aria-label={isEnglish ? "Account Settings" : "Pengaturan Akun"}
            >
              <Settings size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-background text-foreground">

      {/* CAMERA MODAL */}
      {cameraOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-3xl overflow-hidden rounded-lg border border-border bg-card shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <Camera size={20} />
                </div>
                <div>
                  <h2 className="font-semibold text-foreground">{ui.camera}</h2>
                  <p className="text-xs text-muted-foreground">{ui.cameraDescription}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeCamera}
                aria-label={ui.cancel}
                className="flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-foreground"
              >
                <X size={20} />
              </button>
            </div>

            <div className="bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                controls={false}
                disablePictureInPicture
                className="block max-h-[65vh] min-h-[280px] w-full object-contain"
              />
            </div>

            <div className="flex items-center justify-center gap-4 px-5 py-5">
              <button
                type="button"
                onClick={closeCamera}
                className="min-h-[44px] rounded-md border border-border bg-secondary px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-accent"
              >
                {ui.cancel}
              </button>

              <button
                type="button"
                onClick={capturePhoto}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition hover:opacity-95"
                aria-label={ui.takePhoto}
              >
                <Camera size={24} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTAINER: SIDEBAR + CHAT AREA */}
      <div className="relative flex h-full flex-1 overflow-hidden">
        {sidebarOpen && (
          <aside className="hidden w-72 shrink-0 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar lg:w-80 md:flex">
            {renderSidebarContent()}
          </aside>
        )}

        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 z-50 flex bg-black/70 md:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          >
            <div
              className="flex h-full w-80 max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {renderSidebarContent()}
            </div>
          </div>
        )}

        {/* CHAT AREA */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-background">
          {/* TOP MINI BAR */}
          <div className="z-20 flex items-center justify-between gap-2 border-b border-border bg-background px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen((prev) => !prev);
                  setMobileSidebarOpen((prev) => !prev);
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition hover:bg-accent"
                title={sidebarOpen ? (isEnglish ? "Hide Chat List" : "Sembunyikan Obrolan") : (isEnglish ? "Show Chat List" : "Tampilkan Obrolan")}
                aria-label="Toggle Chat Sidebar"
              >
                <PanelLeft size={18} />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setModelMenuOpen((prev) => !prev)}
                  disabled={loading}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-accent"
                >
                  <span>
                    {MODEL_OPTIONS.find((option) => option.id === selectedModel)?.name.split(" ")[0] ?? "DNA AI"}
                  </span>
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`text-muted-foreground transition-transform ${modelMenuOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {modelMenuOpen && (
                  <div className="absolute left-0 top-full z-50 mt-1 w-[280px] overflow-hidden rounded-md border border-border bg-card p-1.5 shadow-xl">
                    {MODEL_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          setSelectedModel(option.id);
                          setModelMenuOpen(false);
                        }}
                        className={`flex min-h-[44px] w-full items-start gap-2.5 rounded-sm px-3 py-2 text-left transition ${
                          selectedModel === option.id
                            ? "border border-primary bg-secondary text-foreground"
                            : "text-card-foreground hover:bg-accent"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <span className="block text-xs font-semibold">{option.name}</span>
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{option.description}</p>
                        </div>
                        {selectedModel === option.id && <Check size={14} className="mt-0.5 shrink-0 text-primary" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex min-w-0 items-center gap-2">
                {editingSessionId === activeSessionId ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveRename(activeSessionId);
                    }}
                    className="flex items-center gap-1"
                  >
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onBlur={() => handleSaveRename(activeSessionId)}
                      autoFocus
                      className="min-h-[36px] rounded-sm border border-primary bg-input px-2 py-0.5 text-xs text-foreground outline-none"
                    />
                    <button
                      type="submit"
                      aria-label={isEnglish ? "Save title" : "Simpan judul"}
                      className="flex h-9 w-9 items-center justify-center rounded-sm text-primary hover:bg-accent"
                    >
                      <Check size={14} />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => handleStartRename(currentSession, e)}
                    className="flex min-h-[44px] items-center gap-1.5 truncate text-left text-xs font-medium text-muted-foreground transition hover:text-foreground"
                    title={isEnglish ? "Click to rename chat" : "Klik untuk mengubah judul chat"}
                  >
                    <span className="max-w-[120px] truncate sm:max-w-xs">{currentSession?.title || (isEnglish ? "New Chat" : "Chat Baru")}</span>
                    <Edit3 size={12} aria-hidden="true" className="shrink-0 opacity-60" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {canvasArtifact && !isCanvasOpen && (
                <button
                  type="button"
                  onClick={() => setIsCanvasOpen(true)}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-md border border-primary bg-secondary px-3 text-xs font-semibold text-foreground transition hover:bg-accent"
                  title={isEnglish ? "Open Canvas" : "Buka Canvas"}
                >
                  <Eye size={14} className="text-primary" aria-hidden="true" />
                  <span className="hidden sm:inline">Canvas</span>
                </button>
              )}

              {messages.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setExportMenuOpen((prev) => !prev)}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition hover:bg-accent"
                    title={isEnglish ? "Export Chat" : "Ekspor Obrolan"}
                  >
                    <Download size={14} className="text-primary" aria-hidden="true" />
                    <span className="hidden sm:inline">{isEnglish ? "Export" : "Ekspor"}</span>
                    <ChevronDown
                      size={12}
                      aria-hidden="true"
                      className={`text-muted-foreground transition-transform ${exportMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {exportMenuOpen && (
                    <div className="absolute right-0 top-full z-50 mt-1.5 w-52 overflow-hidden rounded-md border border-border bg-card p-1.5 shadow-xl">
                      <div className="border-b border-border px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground">
                        {isEnglish ? "Export Conversation" : "Ekspor Obrolan"}
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          setExportMenuOpen(false);
                          await exportChatToPdf({
                            title: currentSession?.title || "DNA AI Chat",
                            messages,
                            locale: locale === "en" ? "en" : "id",
                          });
                          toast.success(isEnglish ? "PDF downloaded!" : "PDF obrolan berhasil diunduh.");
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-xs text-card-foreground transition hover:bg-accent"
                      >
                        <FileText size={14} className="text-primary" aria-hidden="true" />
                        <span>{isEnglish ? "Download PDF (.pdf)" : "Unduh PDF (.pdf)"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          setExportMenuOpen(false);
                          await exportChatToDocx({
                            title: currentSession?.title || "DNA AI Chat",
                            messages,
                            locale: locale === "en" ? "en" : "id",
                          });
                          toast.success(isEnglish ? "Word (.docx) downloaded!" : "Word (.docx) berhasil diunduh.");
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-xs text-card-foreground transition hover:bg-accent"
                      >
                        <FileText size={14} className="text-primary" aria-hidden="true" />
                        <span>{isEnglish ? "Download Word (.docx)" : "Unduh Word (.docx)"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          setExportMenuOpen(false);
                          const ok = await copyChatForNotion({
                            title: currentSession?.title || "DNA AI Chat",
                            messages,
                            locale: locale === "en" ? "en" : "id",
                          });
                          if (ok) {
                            toast.success(isEnglish ? "Copied Markdown format!" : "Format Markdown disalin ke clipboard.");
                          }
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-xs text-card-foreground transition hover:bg-accent"
                      >
                        <Copy size={14} className="text-primary" aria-hidden="true" />
                        <span>{isEnglish ? "Copy for Notion" : "Salin untuk Notion"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setExportMenuOpen(false);
                          downloadChatForNotion({
                            title: currentSession?.title || "DNA AI Chat",
                            messages,
                            locale: locale === "en" ? "en" : "id",
                          });
                          toast.success(isEnglish ? "Markdown (.md) downloaded!" : "File Markdown (.md) diunduh.");
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-xs text-card-foreground transition hover:bg-accent"
                      >
                        <Download size={14} className="text-primary" aria-hidden="true" />
                        <span>{isEnglish ? "Download Markdown (.md)" : "Unduh Markdown (.md)"}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    stopAiSpeaking();
                    setMessages([]);
                    setSessions((prev) =>
                      prev.map((s) => (s.id === activeSessionId ? { ...s, messages: [], updatedAt: Date.now() } : s))
                    );
                  }}
                  className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-secondary text-muted-foreground transition hover:bg-accent hover:text-foreground"
                  title={isEnglish ? "Clear messages" : "Hapus pesan"}
                  aria-label={isEnglish ? "Clear messages" : "Hapus pesan"}
                >
                  <Trash2 size={16} />
                </button>
              )}

              <button
                type="button"
                onClick={() => handleCreateNewChat()}
                className="flex min-h-[44px] items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition hover:opacity-95"
                title={isEnglish ? "New Chat" : "Chat Baru"}
              >
                <Plus size={15} aria-hidden="true" />
                <span className="hidden sm:inline">{isEnglish ? "New Chat" : "Chat Baru"}</span>
              </button>
            </div>
          </div>

          {/* MESSAGES */}
          <div className="flex-1 overflow-y-auto p-4 lg:p-8">
            {messages.length === 0 ? (
              <div className="mx-auto flex min-h-[440px] max-w-2xl flex-col justify-center">
                <div className="flex items-center gap-3">
                  <Image
                    src="/logo-dna.png"
                    alt="DNA AI"
                    width={36}
                    height={36}
                    priority
                    className="object-contain"
                  />
                  <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {ui.heroTitle}
                  </h1>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {ui.heroDescription}
                </p>

                <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setInput("/plan ")}
                    className="flex min-h-[72px] flex-col justify-between rounded-md border border-border bg-card p-3.5 text-left transition hover:border-primary"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded-sm border border-border bg-secondary px-1.5 py-0.5 font-mono text-xs font-bold text-primary">
                        /plan
                      </span>
                      <span className="text-sm font-semibold text-card-foreground">
                        {isEnglish ? "Plan & Checklist" : "Rencana & Checklist"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {isEnglish
                        ? "Map out system structure and implementation steps."
                        : "Susun struktur arsitektur dan langkah kerja berurutan."}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setInput("/goal ")}
                    className="flex min-h-[72px] flex-col justify-between rounded-md border border-border bg-card p-3.5 text-left transition hover:border-primary"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded-sm border border-border bg-secondary px-1.5 py-0.5 font-mono text-xs font-bold text-primary">
                        /goal
                      </span>
                      <span className="text-sm font-semibold text-card-foreground">
                        {isEnglish ? "Multi-Step Task" : "Eksekusi Bertahap"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {isEnglish
                        ? "Run longer research or coding tasks with step reports."
                        : "Jalankan tugas riset atau coding panjang secara bertahap."}
                    </p>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-4xl space-y-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[90%] rounded-lg px-4 py-3.5 sm:max-w-[82%] ${
                        message.role === "user"
                          ? "border border-border bg-secondary text-foreground"
                          : "border border-border bg-card text-card-foreground"
                      }`}
                    >
                      {message.imagePreview && (
                        <div className="mb-3 overflow-hidden rounded-md border border-border">
                          <img
                            src={message.imagePreview}
                            alt={message.fileName || ui.sentPhotoAlt}
                            className="max-h-[420px] max-w-full object-contain"
                          />
                        </div>
                      )}

                      {message.fileName && (
                        <div className="mb-3 flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-2 text-xs text-foreground">
                          {message.fileName.match(/\.(png|jpe?g|webp)$/i) ? (
                            <ImageIcon size={15} className="text-primary" aria-hidden="true" />
                          ) : (
                            <FileText size={15} className="text-primary" aria-hidden="true" />
                          )}
                          <span className="truncate">{message.fileName}</span>
                        </div>
                      )}

                      {message.role === "assistant" ? (
                        <>
                          {message.agentData && (
                            <div className="mb-3 rounded-md border border-border bg-secondary p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                                <div className="flex items-center gap-2">
                                  <Bot size={15} className="text-primary" aria-hidden="true" />
                                  <span className="text-xs font-semibold text-foreground">
                                    Mode Tugas Agen
                                  </span>
                                  <span className="rounded-sm border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground">
                                    {message.agentData.status === "completed" ? "Selesai" : message.agentData.status}
                                  </span>
                                </div>
                                {message.agentData.stepsTaken ? (
                                  <span className="font-mono text-[11px] text-muted-foreground">
                                    {message.agentData.stepsTaken} langkah
                                  </span>
                                ) : null}
                              </div>

                              {message.agentData.subtasks && message.agentData.subtasks.length > 0 && (
                                <div className="mt-2.5 space-y-1">
                                  {message.agentData.subtasks.map((st, idx) => (
                                    <div
                                      key={st.id || idx}
                                      className="flex items-center justify-between rounded-sm border border-border bg-card px-2.5 py-1.5 text-xs"
                                    >
                                      <span className="truncate text-foreground">
                                        {idx + 1}. {st.title}
                                      </span>
                                      <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                                        {st.status}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          <AntigravityMessageContent
                            content={message.content}
                            sources={message.sources}
                            onSelectOption={(opt) => sendMessage(opt)}
                            onExecuteCommand={(cmd) => sendMessage(cmd)}
                            onOpenCanvas={(art) => {
                              setCanvasArtifact(art);
                              setIsCanvasOpen(true);
                            }}
                            isEnglish={isEnglish}
                          />
                        </>
                      ) : (
                        <div className="whitespace-pre-wrap text-sm leading-7">
                          {message.content}
                        </div>
                      )}

                      {message.role === "assistant" && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-2.5 text-xs text-muted-foreground">
                          <button
                            type="button"
                            onClick={() => {
                              if (isSpeaking) {
                                stopAiSpeaking();
                              } else {
                                playAiVoice(null, message.content);
                              }
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm px-2.5 py-1 transition hover:bg-accent hover:text-foreground"
                          >
                            <Volume2 size={14} className="text-primary" aria-hidden="true" />
                            <span>
                              {isSpeaking
                                ? isEnglish
                                  ? "Stop"
                                  : "Hentikan"
                                : isEnglish
                                ? "Listen"
                                : "Dengarkan"}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(message.content);
                                setCopiedMessageId(message.id);
                                setTimeout(() => setCopiedMessageId(null), 2000);
                                toast.success(isEnglish ? "Message copied!" : "Pesan disalin.");
                              } catch {}
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm px-2.5 py-1 transition hover:bg-accent hover:text-foreground"
                          >
                            {copiedMessageId === message.id ? (
                              <>
                                <Check size={14} className="text-primary" aria-hidden="true" />
                                <span className="font-semibold text-primary">
                                  {isEnglish ? "Copied" : "Tersalin"}
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy size={14} aria-hidden="true" />
                                <span>{isEnglish ? "Copy" : "Salin"}</span>
                              </>
                            )}
                          </button>

                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setExportingMessageId(
                                  exportingMessageId === message.id ? null : message.id
                                )
                              }
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm px-2.5 py-1 transition hover:bg-accent hover:text-foreground"
                            >
                              <Download size={14} aria-hidden="true" />
                              <span>{isEnglish ? "Export" : "Ekspor"}</span>
                            </button>

                            {exportingMessageId === message.id && (
                              <div className="absolute bottom-full left-0 z-50 mb-1.5 w-48 overflow-hidden rounded-md border border-border bg-card p-1 shadow-xl">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setExportingMessageId(null);
                                    await exportChatToPdf({
                                      title: currentSession?.title || "DNA AI Response",
                                      messages: [],
                                      singleMessageContent: message.content,
                                      locale: locale === "en" ? "en" : "id",
                                    });
                                    toast.success(isEnglish ? "PDF downloaded!" : "PDF pesan diunduh.");
                                  }}
                                  className="flex min-h-[36px] w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-xs text-card-foreground hover:bg-accent"
                                >
                                  <FileText size={13} className="text-primary" aria-hidden="true" />
                                  <span>PDF (.pdf)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setExportingMessageId(null);
                                    await exportChatToDocx({
                                      title: currentSession?.title || "DNA AI Response",
                                      messages: [],
                                      singleMessageContent: message.content,
                                      locale: locale === "en" ? "en" : "id",
                                    });
                                    toast.success(isEnglish ? "Word (.docx) downloaded!" : "Word (.docx) diunduh.");
                                  }}
                                  className="flex min-h-[36px] w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-xs text-card-foreground hover:bg-accent"
                                >
                                  <FileText size={13} className="text-primary" aria-hidden="true" />
                                  <span>Word (.docx)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setExportingMessageId(null);
                                    const ok = await copyChatForNotion({
                                      title: currentSession?.title || "DNA AI Response",
                                      messages: [],
                                      singleMessageContent: message.content,
                                      locale: locale === "en" ? "en" : "id",
                                    });
                                    if (ok) toast.success(isEnglish ? "Copied Markdown format!" : "Format Notion disalin.");
                                  }}
                                  className="flex min-h-[36px] w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-xs text-card-foreground hover:bg-accent"
                                >
                                  <Copy size={13} className="text-primary" aria-hidden="true" />
                                  <span>{isEnglish ? "Copy for Notion" : "Salin untuk Notion"}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isSpeaking && (
                  <div className="flex items-center justify-between rounded-md border border-border bg-card px-4 py-2.5 text-sm text-foreground">
                    <div className="flex items-center gap-2">
                      <Volume2 size={17} className="text-primary" aria-hidden="true" />
                      <span className="font-medium">{ui.speaking}</span>
                    </div>
                    <button
                      type="button"
                      onClick={stopAiSpeaking}
                      className="flex min-h-[36px] items-center gap-1 rounded-sm px-2.5 text-xs font-semibold text-primary hover:underline"
                    >
                      <VolumeX size={14} aria-hidden="true" />
                      <span>{isEnglish ? "Stop" : "Hentikan"}</span>
                    </button>
                  </div>
                )}

                {loading && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-2.5 rounded-md border border-border bg-card px-4 py-3 text-xs font-medium text-muted-foreground">
                      <Loader2 size={15} className="animate-spin text-primary" aria-hidden="true" />
                      <span>
                        {isAgentMode
                          ? isEnglish
                            ? "Running multi-step agent task..."
                            : "Menjalankan tugas bertahap..."
                          : isEnglish
                          ? "Generating response..."
                          : "Menyiapkan jawaban..."}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* INPUT AREA */}
          <div className="border-t border-border bg-background px-4 py-3.5 lg:px-6 lg:py-4">
            <div className="mx-auto max-w-4xl">
              {imageUrl.trim() && (
                <div className="mb-3 flex items-center justify-between rounded-md border border-border bg-card px-4 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Link2 size={16} className="shrink-0 text-primary" aria-hidden="true" />
                    <span className="truncate text-sm text-foreground">{imageUrl}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl("");
                      setImageUrlOpen(false);
                    }}
                    aria-label="Hapus tautan"
                    className="flex h-9 w-9 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}

              {file && (
                <div className="mb-3 flex items-center justify-between rounded-md border border-border bg-card px-4 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    {file.type.startsWith("image/") ? (
                      <ImageIcon size={16} className="shrink-0 text-primary" aria-hidden="true" />
                    ) : (
                      <FileText size={16} className="shrink-0 text-primary" aria-hidden="true" />
                    )}
                    <span className="truncate text-sm text-foreground">{file.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={removeFile}
                    aria-label="Hapus lampiran"
                    className="flex h-9 w-9 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}

              <div className="relative rounded-lg border border-border bg-card p-2 focus-within:border-primary">
                {slashMenuOpen && (
                  <AntigravitySlashMenu
                    filter={slashFilter}
                    selectedIndex={slashIndex}
                    onSelect={handleSelectSlashCommand}
                    onClose={() => setSlashMenuOpen(false)}
                  />
                )}

                <textarea
                  value={input}
                  onChange={(event) => {
                    const val = event.target.value;
                    setInput(val);
                    if (val.startsWith("/")) {
                      setSlashMenuOpen(true);
                      setSlashFilter(val.slice(1));
                    } else {
                      setSlashMenuOpen(false);
                    }
                  }}
                  onKeyDown={handleKeyDown}
                  aria-label={ui.placeholder}
                  placeholder={ui.placeholder}
                  rows={3}
                  disabled={loading}
                  className="w-full resize-none bg-transparent px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60"
                />

                <div className="flex items-center justify-between gap-2 px-1.5 pb-1">
                  <div className="flex items-center gap-1.5">
                    <div className="relative">
                      <input
                        ref={fileInputRef}
                        type="file"
                        hidden
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp"
                        onChange={handleFileChange}
                        disabled={loading}
                      />

                      <button
                        type="button"
                        onClick={() => setToolMenuOpen((prev) => !prev)}
                        disabled={loading}
                        className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition hover:bg-accent disabled:opacity-40"
                        aria-label={ui.tools}
                        title={ui.tools}
                      >
                        <Plus
                          size={18}
                          className={`transition-transform ${toolMenuOpen ? "rotate-45" : ""}`}
                        />
                      </button>

                      {toolMenuOpen && (
                        <div className="absolute bottom-full left-0 z-50 mb-2 w-[275px] rounded-md border border-border bg-card p-1.5 shadow-xl sm:w-[290px]">
                          {isMobileOrTablet && (
                            <button
                              type="button"
                              onClick={() => {
                                setToolMenuOpen(false);
                                openCamera();
                              }}
                              disabled={loading || cameraLoading}
                              className="flex min-h-[44px] w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition hover:bg-accent disabled:opacity-40"
                            >
                              <Camera size={17} className="shrink-0 text-primary" aria-hidden="true" />
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold text-card-foreground">{ui.cameraTool}</div>
                                <p className="truncate text-xs text-muted-foreground">{ui.cameraDescription}</p>
                              </div>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setToolMenuOpen(false);
                              fileInputRef.current?.click();
                            }}
                            disabled={loading}
                            className="flex min-h-[44px] w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition hover:bg-accent disabled:opacity-40"
                          >
                            <Paperclip size={17} className="shrink-0 text-primary" aria-hidden="true" />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-card-foreground">{ui.attachTool}</div>
                              <p className="truncate text-xs text-muted-foreground">
                                {isEnglish ? "Upload file from device" : "Unggah file dari perangkat"}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setToolMenuOpen(false);
                              router.push("/ai-arcade");
                            }}
                            className="flex min-h-[44px] w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition hover:bg-accent"
                          >
                            <Gamepad2 size={17} className="shrink-0 text-primary" aria-hidden="true" />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-card-foreground">Arcade Game</div>
                              <p className="truncate text-xs text-muted-foreground">
                                {isEnglish ? "Mini browser games" : "Koleksi game browser"}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setToolMenuOpen(false);
                              router.push("/showcase");
                            }}
                            className="flex min-h-[44px] w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition hover:bg-accent"
                          >
                            <Lightbulb size={17} className="shrink-0 text-primary" aria-hidden="true" />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-card-foreground">
                                {isEnglish ? "Prompt Gallery" : "Galeri Prompt"}
                              </div>
                              <p className="truncate text-xs text-muted-foreground">
                                {isEnglish ? "Ready-to-use prompt templates" : "Contoh prompt siap pakai"}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setToolMenuOpen(false);
                              router.push("/ai-code");
                            }}
                            className="flex min-h-[44px] w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition hover:bg-accent"
                          >
                            <Code2 size={17} className="shrink-0 text-primary" aria-hidden="true" />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-card-foreground">AI Code Studio</div>
                              <p className="truncate text-xs text-muted-foreground">
                                {isEnglish ? "Code, web & app builder" : "Coding, pembuatan web, dan skrip"}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setToolMenuOpen(false);
                              router.push("/ai-design");
                            }}
                            className="flex min-h-[44px] w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition hover:bg-accent"
                          >
                            <Palette size={17} className="shrink-0 text-primary" aria-hidden="true" />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-card-foreground">{ui.designTool}</div>
                              <p className="truncate text-xs text-muted-foreground">
                                {isEnglish ? "Visual design & background remover" : "Desain visual & hapus latar belakang"}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setToolMenuOpen(false);
                              router.push("/ai-animation");
                            }}
                            className="flex min-h-[44px] w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition hover:bg-accent"
                          >
                            <Film size={17} className="shrink-0 text-primary" aria-hidden="true" />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-card-foreground">{ui.animationTool}</div>
                              <p className="truncate text-xs text-muted-foreground">
                                {isEnglish ? "Animation & motion prompts" : "Konsep video & animasi"}
                              </p>
                            </div>
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setWebSearchEnabled((prev) => !prev)}
                      disabled={loading}
                      aria-pressed={webSearchEnabled}
                      className={`flex h-11 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition ${
                        webSearchEnabled
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-secondary text-foreground hover:bg-accent"
                      } disabled:opacity-40`}
                      aria-label={isEnglish ? "Web Search" : "Pencarian Web"}
                    >
                      <Globe size={16} aria-hidden="true" />
                      <span className="hidden sm:inline">
                        {webSearchEnabled
                          ? isEnglish
                            ? "Web Active"
                            : "Web Aktif"
                          : "Web"}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleOpenVoiceMode}
                      disabled={loading}
                      className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition hover:bg-accent disabled:opacity-40"
                      aria-label={isEnglish ? "Open Voice Mode" : "Buka Mode Suara"}
                      title={isEnglish ? "Voice Mode" : "Mode Suara"}
                    >
                      <Mic size={18} />
                    </button>

                    <button
                      type="button"
                      onClick={() => sendMessage()}
                      disabled={loading || (!input.trim() && !file && !imageUrl.trim())}
                      aria-label={isEnglish ? "Send message" : "Kirim pesan"}
                      className="flex h-11 w-11 items-center justify-center rounded-md bg-primary text-primary-foreground transition hover:opacity-95 disabled:opacity-40"
                    >
                      <Send size={18} />
                    </button>
                  </div>
                </div>
              </div>

              <p className="mt-2 text-center text-xs text-muted-foreground">
                {isEnglish
                  ? "DNA AI can make mistakes. Verify important information."
                  : "DNA AI dapat membuat kesalahan. Periksa kembali informasi penting."}
              </p>
            </div>
          </div>
        </div>

        {/* LIVE CANVAS PANEL */}
        <ChatCanvas
          isOpen={isCanvasOpen}
          onClose={() => setIsCanvasOpen(false)}
          artifact={canvasArtifact}
          isEnglish={isEnglish}
        />
      </div>

      {voiceOverlayOpen && (
        <VoiceModeOverlay
          isOpen={voiceOverlayOpen}
          status={voiceModeStatus}
          voiceLevel={voiceLevel}
          isPaused={isVoicePaused}
          latestReply={latestVoiceReply}
          onClose={handleCloseVoiceMode}
          onTogglePause={handleTogglePauseVoice}
          onSendNow={handleSendNowVoice}
          onStopSpeaking={stopAiSpeaking}
          locale={locale === "en" ? "en" : "id"}
          voiceTone={voiceTone}
          onVoiceToneChange={setVoiceTone}
        />
      )}
    </div>
  );
}