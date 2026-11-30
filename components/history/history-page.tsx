"use client";

import { useEffect, useMemo, useState } from "react";
import {
  History,
  Search,
  Copy,
  Trash2,
  Eye,
  Calendar,
  Filter,
  X,
  Download,
  Code2,
  FileCode2,
  FolderOpen,
  Layers3,
  Check,
  Volume2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { useLanguage } from "@/components/shared/language-provider";
import { speakNaturalVoice, stopNaturalVoice } from "@/lib/natural-voice";

type HistoryItem = {
  id: string;
  feature: string;
  prompt: string;
  result: string;
  createdAt: string;
};

type AIProjectFile = {
  path: string;
  content: string;
};

type AIProject = {
  projectName: string;
  type: "web" | "game" | "software";
  description: string;
  files: AIProjectFile[];
  mode?: string;
};

const featureFilters = [
  {
    value: "All",
    id: "Semua",
    en: "All",
  },
  {
    value: "AI Code",
    id: "AI Code",
    en: "AI Code",
  },
  {
    value: "AI Asisten",
    id: "AI Asisten",
    en: "AI Assistant",
  },
  {
    value: "AI Design",
    id: "Desain AI",
    en: "AI Design",
  },
  {
    value: "AI Animation",
    id: "Animasi AI",
    en: "AI Animation",
  },
];

function parsePromptText(rawPrompt: string, fallback = ""): string {
  if (!rawPrompt) return fallback;
  if (rawPrompt.startsWith("{") && rawPrompt.includes('"image"')) {
    try {
      const parsed = JSON.parse(rawPrompt);
      if (parsed && typeof parsed === "object") {
        return (typeof parsed.text === "string" && parsed.text.trim()) ? parsed.text : "Foto";
      }
    } catch {}
  }
  return rawPrompt;
}

function cleanPreviewText(text: string): string {
  if (!text) return "";
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*_~`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseAIProject(result: string): AIProject | null {
  if (!result || typeof result !== "string") {
    return null;
  }

  try {
    const parsed = JSON.parse(result);

    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const projectData =
      "project" in parsed &&
      parsed.project &&
      typeof parsed.project === "object" &&
      !Array.isArray(parsed.project)
        ? (parsed.project as Record<string, unknown>)
        : (parsed as Record<string, unknown>);

    const rawProjectName = projectData.projectName;
    const rawDescription = projectData.description;
    const rawFiles = projectData.files;

    if (
      typeof rawProjectName !== "string" ||
      !rawProjectName.trim() ||
      !Array.isArray(rawFiles)
    ) {
      return null;
    }

    const rawType =
      typeof projectData.type === "string"
        ? projectData.type.toLowerCase()
        : "web";

    const type: AIProject["type"] =
      rawType === "game"
        ? "game"
        : rawType === "software"
        ? "software"
        : "web";

    const files = rawFiles.filter(
      (file: unknown): file is AIProjectFile =>
        Boolean(file) &&
        typeof file === "object" &&
        typeof (file as AIProjectFile).path === "string" &&
        typeof (file as AIProjectFile).content === "string"
    );

    const rawMode =
      typeof (parsed as Record<string, unknown>).mode === "string"
        ? (parsed as Record<string, unknown>).mode
        : typeof projectData.mode === "string"
        ? projectData.mode
        : undefined;

    return {
      projectName: rawProjectName.trim(),
      type,
      description:
        typeof rawDescription === "string"
          ? rawDescription.trim()
          : "",
      files,
      mode:
        typeof rawMode === "string" && rawMode.trim()
          ? rawMode.trim()
          : undefined,
    };
  } catch {
    return null;
  }
}

function getProjectTypeLabel(
  type: AIProject["type"],
  isIndonesia: boolean
) {
  if (type === "web") {
    return isIndonesia ? "Web" : "Web";
  }

  if (type === "game") {
    return isIndonesia ? "Game" : "Game";
  }

  return isIndonesia ? "Software" : "Software";
}

function getProjectModeLabel(
  mode: string | undefined,
  isIndonesia: boolean
) {
  if (!mode) {
    return isIndonesia ? "Build" : "Build";
  }

  const normalized = mode.toLowerCase();

  if (
    normalized.includes("regenerate") ||
    normalized.includes("modify")
  ) {
    return isIndonesia ? "Regenerate" : "Regenerate";
  }

  return isIndonesia ? "Build" : "Build";
}

export default function HistoryPage() {
  const { locale } = useLanguage();

  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [selected, setSelected] =
    useState<HistoryItem | null>(null);

  const [activeProjectFile, setActiveProjectFile] =
    useState<AIProjectFile | null>(null);

  const [copiedFile, setCopiedFile] = useState(false);

  const [downloadingZip, setDownloadingZip] = useState(false);

  const [chatMessages, setChatMessages] = useState<
    { role: "user" | "assistant"; content: string; image?: string }[]
  >([]);

  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);

  function handleCloseModal() {
    stopNaturalVoice();
    setSpeakingIndex(null);
    setSelected(null);
  }

  const isIndonesia = locale === "id";

  async function loadHistory() {
    try {
      setLoading(true);

      const res = await fetch("/api/history");

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error ||
            (isIndonesia
              ? "Gagal memuat riwayat"
              : "Failed to load history")
        );
      }

      setItems(data.history ?? []);
    } catch (error) {
      console.error(error);

      toast.error(
        isIndonesia
          ? "Gagal memuat riwayat."
          : "Failed to load history."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  const filtered = useMemo(() => {
    const searchValue = search
      .toLowerCase()
      .trim();

    return items.filter((item) => {
      const aiProject = parseAIProject(item.result);

      const projectSearchText = aiProject
        ? [
            aiProject.projectName,
            aiProject.type,
            aiProject.description,
            aiProject.mode ?? "",
            ...aiProject.files.map(
              (file) => file.path
            ),
          ]
            .join(" ")
            .toLowerCase()
        : "";

      const matchSearch =
        !searchValue ||
        item.prompt
          .toLowerCase()
          .includes(searchValue) ||
        item.result
          .toLowerCase()
          .includes(searchValue) ||
        item.feature
          .toLowerCase()
          .includes(searchValue) ||
        projectSearchText.includes(searchValue);

      const aiAssistantFeatures = [
        "AI Asisten",
        "AI Assistant",
        "AI Tech Assistant",
        "AI Debugger",
        "Image Prompt",
        "AI Document",
        "AI OCR",
        "AI Translator",
      ];

      const matchFilter =
        filter === "All" ||
        (filter === "AI Asisten"
          ? aiAssistantFeatures.includes(item.feature)
          : item.feature === filter);

      return matchSearch && matchFilter;
    });
  }, [items, search, filter]);

  async function deleteHistory(id: string) {
    try {
      const res = await fetch(
        `/api/history/${id}`,
        {
          method: "DELETE",
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error ||
            (isIndonesia
              ? "Gagal menghapus riwayat"
              : "Failed to delete history")
        );
      }

      setItems((prev) =>
        prev.filter((item) => item.id !== id)
      );

      try {
        window.localStorage.removeItem(
          getConversationStorageKey(id)
        );
      } catch (error) {
        console.error(
          "Failed to remove saved history conversation:",
          error
        );
      }

      if (selected?.id === id) {
        setSelected(null);
        setChatMessages([]);
        setChatInput("");
      }

      toast.success(
        isIndonesia
          ? "Riwayat berhasil dihapus."
          : "History deleted."
      );
    } catch (error) {
      console.error(error);

      toast.error(
        isIndonesia
          ? "Gagal menghapus riwayat."
          : "Failed to delete history."
      );
    }
  }

  async function copyText(text: string) {
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);

      toast.success(
        isIndonesia
          ? "Berhasil disalin."
          : "Copied."
      );
    } catch (error) {
      console.error(error);

      toast.error(
        isIndonesia
          ? "Gagal menyalin."
          : "Failed to copy."
      );
    }
  }

  async function copyFileCode(content: string) {
    if (!content) return;

    try {
      await navigator.clipboard.writeText(content);
      setCopiedFile(true);

      toast.success(
        isIndonesia
          ? "Kode berhasil disalin!"
          : "Code copied successfully!"
      );

      window.setTimeout(() => {
        setCopiedFile(false);
      }, 2000);
    } catch {
      toast.error(
        isIndonesia
          ? "Gagal menyalin kode."
          : "Failed to copy code."
      );
    }
  }

  async function downloadHistoryProject(aiProject: AIProject) {
    if (!aiProject || !Array.isArray(aiProject.files) || aiProject.files.length === 0) {
      return;
    }

    try {
      setDownloadingZip(true);

      const response = await fetch("/api/ai-code/export", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          projectName: aiProject.projectName,
          files: aiProject.files,
        }),
      });

      if (!response.ok) {
        throw new Error("Export failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${aiProject.projectName || "ai-project"}.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);

      toast.success(
        isIndonesia
          ? "Project ZIP berhasil diunduh!"
          : "Project ZIP downloaded successfully!"
      );
    } catch {
      toast.error(
        isIndonesia
          ? "Gagal mengunduh project ZIP."
          : "Failed to download project ZIP."
      );
    } finally {
      setDownloadingZip(false);
    }
  }

  function getConversationStorageKey(id: string) {
    return `dna-ai-history-conversation:${id}`;
  }

  function openConversation(item: HistoryItem) {
    setSelected(item);
    setChatInput("");
    setCopiedFile(false);

    if (item.feature === "AI Design") {
      setChatMessages([]);
      setActiveProjectFile(null);
      return;
    }

    if (item.feature === "AI Code") {
      setChatMessages([]);
      const project = parseAIProject(item.result);
      setActiveProjectFile(project?.files[0] ?? null);
      return;
    }

    let promptText = item.prompt;
    let promptImage: string | undefined = undefined;

    if (item.prompt && item.prompt.startsWith("{") && item.prompt.includes('"image"')) {
      try {
        const parsedPrompt = JSON.parse(item.prompt);
        if (parsedPrompt && typeof parsedPrompt === "object") {
          promptText = typeof parsedPrompt.text === "string" ? parsedPrompt.text : promptText;
          promptImage = typeof parsedPrompt.image === "string" ? parsedPrompt.image : undefined;
        }
      } catch {}
    }

    // Fallback untuk riwayat lama (seperti God of War / Kratos) yang dibuat sebelum fitur simpan foto aktif
    if (!promptImage) {
      const lowerResult = (item.result || "").toLowerCase();
      const lowerPrompt = (item.prompt || "").toLowerCase();
      if (
        lowerResult.includes("god of war") ||
        lowerResult.includes("kratos") ||
        lowerPrompt.includes("ini game apa")
      ) {
        promptImage = "/god-of-war.jpg";
      }
    }

    try {
      const saved = window.localStorage.getItem(
        getConversationStorageKey(item.id)
      );

      if (saved) {
        const parsed = JSON.parse(saved);

        if (
          Array.isArray(parsed) &&
          parsed.every(
            (message) =>
              message &&
              (message.role === "user" ||
                message.role === "assistant") &&
              typeof message.content === "string"
          )
        ) {
          if (promptImage && parsed.length > 0 && parsed[0].role === "user") {
            parsed[0].image = promptImage;
          }
          setChatMessages(parsed);
          return;
        }
      }
    } catch (error) {
      console.error(
        "Failed to restore history conversation:",
        error
      );
    }

    setChatMessages([
      {
        role: "user",
        content: promptText,
        image: promptImage,
      },
      {
        role: "assistant",
        content: item.result,
      },
    ]);
  }

  function persistConversationMessages(
    historyId: string,
    messages: {
      role: "user" | "assistant";
      content: string;
      image?: string;
    }[]
  ) {
    try {
      window.localStorage.setItem(
        getConversationStorageKey(historyId),
        JSON.stringify(messages)
      );
    } catch (error) {
      console.error(
        "Failed to persist history conversation:",
        error
      );
    }
  }

  async function sendConversationMessage() {
    const message = chatInput.trim();

    if (
      !message ||
      chatLoading ||
      !selected
    ) {
      return;
    }

    const previousMessages = [
      ...chatMessages,
    ];

    const nextMessages = [
      ...previousMessages,
      {
        role: "user" as const,
        content: message,
      },
    ];

    setChatMessages(nextMessages);

    persistConversationMessages(
      selected.id,
      nextMessages
    );

    setChatInput("");
    setChatLoading(true);

    try {
      const formData = new FormData();

      formData.append(
        "message",
        message
      );

      formData.append(
        "model",
        "gemini-2.5-flash"
      );

      formData.append(
        "locale",
        locale
      );

      formData.append(
        "conversation",
        nextMessages
          .map(
            (entry) =>
              `${
                entry.role === "user"
                  ? "User"
                  : "AI"
              }: ${entry.content}`
          )
          .join("\n\n")
      );

      const response = await fetch(
        "/api/ai-assistant",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
            (isIndonesia
              ? "Gagal menghubungi AI."
              : "Failed to contact AI.")
        );
      }

      setChatMessages((prev) => {
        const updatedMessages = [
          ...prev,
          {
            role: "assistant" as const,
            content:
              data.result ||
              (isIndonesia
                ? "AI tidak memberikan jawaban."
                : "The AI did not return a response."),
          },
        ];

        persistConversationMessages(
          selected.id,
          updatedMessages
        );

        return updatedMessages;
      });
    } catch (error) {
      console.error(error);

      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : isIndonesia
                ? "Terjadi kesalahan saat menghubungi AI."
                : "An error occurred while contacting AI.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString(
      isIndonesia
        ? "id-ID"
        : "en-US",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    );
  }

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* HEADER */}
      <div className="flex items-start gap-3 lg:items-center">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-primary lg:h-12 lg:w-12">
          <History size={24} aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground lg:text-3xl">
            {isIndonesia ? "Riwayat" : "History"}
          </h1>
          <p className="text-sm text-muted-foreground lg:text-base">
            {isIndonesia
              ? "Buka kembali percakapan dan hasil kerja AI di akun Gmail kamu."
              : "Reopen conversations and results in your Gmail account."}
          </p>
        </div>
      </div>

      {/* SEARCH & FILTER */}
      <div className="grid gap-3 md:grid-cols-2 lg:gap-4">
        <div className="relative">
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={isIndonesia ? "Cari percakapan" : "Search conversations"}
            placeholder={
              isIndonesia ? "Cari percakapan..." : "Search conversations..."
            }
            className="min-h-[44px] w-full rounded-md border border-border bg-input py-2.5 pl-11 pr-4 text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary"
          />
        </div>

        <div className="relative">
          <Filter
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label={isIndonesia ? "Filter fitur" : "Filter feature"}
            className="min-h-[44px] w-full appearance-none rounded-md border border-border bg-input py-2.5 pl-11 pr-4 text-foreground outline-none transition focus:border-primary"
          >
            {featureFilters.map((item) => (
              <option key={item.value} value={item.value}>
                {isIndonesia ? item.id : item.en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* HISTORY LIST */}
      <div className="space-y-3 lg:space-y-4">
        {loading ? (
          <div className="rounded-lg border border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">
              {isIndonesia ? "Memuat riwayat..." : "Loading history..."}
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center lg:p-10">
            <History size={40} className="mx-auto mb-3 text-muted-foreground" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-foreground">
              {isIndonesia ? "Percakapan tidak ditemukan" : "No conversations found"}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {isIndonesia
                ? "Aktivitas AI akun ini akan muncul di sini."
                : "Your AI activities will appear here."}
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const aiProject =
              item.feature === "AI Code" ? parseAIProject(item.result) : null;

            return (
              <div
                key={item.id}
                className="rounded-lg border border-border bg-card p-4 text-left transition hover:border-primary lg:p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-primary">
                    {item.feature === "AI Code" ? (
                      <Code2 size={18} />
                    ) : (
                      <History size={18} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="line-clamp-2 break-words text-base font-semibold text-foreground lg:text-lg">
                          {aiProject
                            ? aiProject.projectName
                            : parsePromptText(
                                item.prompt,
                                isIndonesia
                                  ? "Percakapan tanpa judul"
                                  : "Untitled conversation"
                              )}
                        </h3>

                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="rounded-sm border border-border bg-secondary px-2 py-0.5 font-medium text-primary">
                            {item.feature}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar size={13} aria-hidden="true" />
                            {formatDate(item.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {aiProject ? (
                      <div className="mt-3 space-y-2.5">
                        <p className="line-clamp-2 break-words text-sm leading-6 text-muted-foreground">
                          {aiProject.description ||
                            (isIndonesia
                              ? "Tidak ada deskripsi project."
                              : "No project description.")}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-secondary px-2.5 py-1 text-xs text-muted-foreground">
                            <Layers3 size={13} />
                            {aiProject.files.length} {isIndonesia ? "file" : "files"}
                          </span>
                          <span className="rounded-sm border border-border bg-secondary px-2.5 py-1 text-xs text-muted-foreground">
                            {getProjectTypeLabel(aiProject.type, isIndonesia)}
                          </span>
                          <span className="rounded-sm border border-border bg-secondary px-2.5 py-1 text-xs text-primary">
                            {getProjectModeLabel(aiProject.mode, isIndonesia)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 line-clamp-2 break-words text-sm leading-6 text-muted-foreground">
                        {cleanPreviewText(item.result) ||
                          (isIndonesia ? "Belum ada hasil." : "No result available.")}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <span className="text-xs text-muted-foreground">
                        {isIndonesia ? "Detail riwayat" : "History details"}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openConversation(item)}
                          className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground transition hover:opacity-95"
                          title={isIndonesia ? "Lihat" : "View"}
                          aria-label={isIndonesia ? "Lihat riwayat" : "View history"}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => copyText(item.prompt)}
                          className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition hover:bg-accent"
                          title={isIndonesia ? "Salin prompt" : "Copy prompt"}
                          aria-label={isIndonesia ? "Salin prompt" : "Copy prompt"}
                        >
                          <Copy size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteHistory(item.id)}
                          className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-secondary text-muted-foreground transition hover:bg-accent hover:text-primary"
                          title={isIndonesia ? "Hapus" : "Delete"}
                          aria-label={isIndonesia ? "Hapus riwayat" : "Delete history"}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* DETAIL MODAL */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 lg:p-6"
          onClick={handleCloseModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-4 lg:px-6">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-foreground lg:text-2xl">
                  {selected.feature === "AI Design"
                    ? "AI Design"
                    : selected.feature === "AI Code"
                    ? parseAIProject(selected.result)?.projectName || "AI Code"
                    : parsePromptText(
                        selected.prompt,
                        isIndonesia ? "Percakapan" : "Conversation"
                      )}
                </h2>

                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground lg:text-sm">
                  <Calendar size={14} aria-hidden="true" />
                  <span>{formatDate(selected.createdAt)}</span>
                  <span>|</span>
                  <span>{selected.feature}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                title={isIndonesia ? "Tutup" : "Close"}
                aria-label={isIndonesia ? "Tutup" : "Close"}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition hover:bg-accent"
              >
                <X size={20} />
              </button>
            </div>

            {selected.feature === "AI Code" ? (
              (() => {
                const aiProject = parseAIProject(selected.result);
                if (!aiProject) {
                  return (
                    <div className="flex-1 overflow-y-auto px-4 py-4 lg:px-6 lg:py-6">
                      <div className="rounded-md border border-border bg-secondary p-5">
                        <h3 className="text-base font-semibold text-primary">
                          {isIndonesia
                            ? "Data project tidak dapat dibaca"
                            : "Project data could not be read"}
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {isIndonesia
                            ? "Hasil AI Code tersimpan dalam format lama."
                            : "The AI Code result uses an older format."}
                        </p>
                        <div className="mt-4 rounded-md border border-border bg-card p-4">
                          <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-6 text-foreground">
                            {selected.result}
                          </pre>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="flex-1 overflow-y-auto px-4 py-4 lg:px-6 lg:py-6">
                    <div className="space-y-5 lg:space-y-6">
                      <div className="rounded-md border border-border bg-secondary p-4 lg:p-5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
                            <Code2 size={20} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                              AI Code Project
                            </p>
                            <h3 className="mt-1 break-words text-xl font-bold text-foreground lg:text-2xl">
                              {aiProject.projectName}
                            </h3>
                            <p className="mt-2 text-sm leading-6 text-muted-foreground">
                              {aiProject.description ||
                                (isIndonesia
                                  ? "Tidak ada deskripsi project."
                                  : "No project description.")}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="rounded-md border border-border bg-secondary p-4">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Layers3 size={14} />
                            <span>{isIndonesia ? "Jumlah File" : "Files"}</span>
                          </div>
                          <p className="mt-2 text-lg font-bold text-foreground">
                            {aiProject.files.length}
                          </p>
                        </div>

                        <div className="rounded-md border border-border bg-secondary p-4">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <FolderOpen size={14} />
                            <span>{isIndonesia ? "Tipe Project" : "Project Type"}</span>
                          </div>
                          <p className="mt-2 text-lg font-bold text-foreground">
                            {getProjectTypeLabel(aiProject.type, isIndonesia)}
                          </p>
                        </div>

                        <div className="rounded-md border border-border bg-secondary p-4">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Code2 size={14} />
                            <span>Mode</span>
                          </div>
                          <p className="mt-2 text-lg font-bold text-foreground">
                            {getProjectModeLabel(aiProject.mode, isIndonesia)}
                          </p>
                        </div>
                      </div>

                      <div>
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <h3 className="text-base font-semibold text-foreground lg:text-lg">
                            Prompt
                          </h3>
                          <button
                            type="button"
                            onClick={() => copyText(selected.prompt)}
                            className="flex min-h-[38px] items-center gap-2 rounded-md border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-accent"
                          >
                            <Copy size={14} />
                            <span>{isIndonesia ? "Salin" : "Copy"}</span>
                          </button>
                        </div>
                        <div className="rounded-md border border-border bg-secondary p-4 text-sm leading-6 text-foreground">
                          {selected.prompt ||
                            (isIndonesia ? "Tidak ada prompt." : "No prompt.")}
                        </div>
                      </div>

                      <div>
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <h3 className="flex items-center gap-2 text-base font-semibold text-foreground lg:text-lg">
                              <FolderOpen size={18} className="text-primary" />
                              <span>Project Files</span>
                            </h3>
                            <span className="rounded-sm border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                              {aiProject.files.length} {isIndonesia ? "file" : "files"}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => downloadHistoryProject(aiProject)}
                            disabled={downloadingZip || aiProject.files.length === 0}
                            className="flex min-h-[38px] items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50"
                          >
                            <Download size={13} />
                            <span>
                              {downloadingZip
                                ? isIndonesia
                                  ? "Mengunduh..."
                                  : "Downloading..."
                                : "Download ZIP"}
                            </span>
                          </button>
                        </div>

                        <div className="overflow-hidden rounded-md border border-border bg-secondary">
                          {aiProject.files.length === 0 ? (
                            <div className="p-5 text-center text-sm text-muted-foreground">
                              {isIndonesia ? "Tidak ada file project." : "No project files."}
                            </div>
                          ) : (
                            <div className="divide-y divide-border">
                              {aiProject.files.map((file, index) => {
                                const isCurrentActive =
                                  (activeProjectFile?.path || aiProject.files[0]?.path) ===
                                  file.path;

                                return (
                                  <button
                                    key={`${file.path}-${index}`}
                                    type="button"
                                    onClick={() => setActiveProjectFile(file)}
                                    className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition ${
                                      isCurrentActive
                                        ? "bg-card text-foreground"
                                        : "text-muted-foreground hover:bg-card"
                                    }`}
                                  >
                                    <div className="flex min-w-0 flex-1 items-start gap-3">
                                      <FileCode2
                                        size={17}
                                        className={`mt-0.5 shrink-0 ${
                                          isCurrentActive ? "text-primary" : "text-muted-foreground"
                                        }`}
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p className="break-all font-mono text-sm font-medium text-foreground">
                                          {file.path}
                                        </p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                          {file.content.split("\n").length}{" "}
                                          {isIndonesia ? "baris" : "lines"} · {file.content.length}{" "}
                                          {isIndonesia ? "karakter" : "characters"}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="shrink-0">
                                      {isCurrentActive ? (
                                        <span className="inline-flex items-center gap-1 rounded-sm bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">
                                          <Eye size={12} />
                                          <span>{isIndonesia ? "Dilihat" : "Viewing"}</span>
                                        </span>
                                      ) : (
                                        <span className="text-xs text-primary">
                                          {isIndonesia ? "Lihat" : "View"}
                                        </span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {(() => {
                          const currentFile =
                            activeProjectFile ??
                            (aiProject.files.length > 0 ? aiProject.files[0] : null);
                          if (!currentFile) return null;

                          return (
                            <div className="mt-4 overflow-hidden rounded-md border border-border bg-background">
                              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary px-4 py-2.5">
                                <div className="flex min-w-0 items-center gap-2">
                                  <FileCode2 size={16} className="shrink-0 text-primary" />
                                  <span className="truncate font-mono text-xs font-semibold text-foreground">
                                    {currentFile.path}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => copyFileCode(currentFile.content)}
                                  className="flex min-h-[34px] items-center gap-1.5 rounded-sm border border-border bg-card px-3 py-1 text-xs font-medium text-foreground transition hover:bg-accent"
                                >
                                  {copiedFile ? (
                                    <>
                                      <Check size={13} className="text-primary" />
                                      <span className="text-primary">
                                        {isIndonesia ? "Tersalin" : "Copied"}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy size={13} />
                                      <span>{isIndonesia ? "Salin Kode" : "Copy Code"}</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              <div className="max-h-[460px] overflow-auto p-4">
                                <pre className="whitespace-pre font-mono text-xs leading-6 text-foreground">
                                  <code>{currentFile.content}</code>
                                </pre>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : selected.feature === "AI Design" ? (
              <div className="flex-1 overflow-y-auto px-4 py-4 lg:px-6 lg:py-6">
                <div className="space-y-5 lg:space-y-6">
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <h3 className="text-base font-semibold text-foreground lg:text-lg">
                        Prompt
                      </h3>
                      <button
                        type="button"
                        onClick={() => copyText(selected.prompt)}
                        className="flex min-h-[38px] items-center gap-2 rounded-md border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-accent"
                      >
                        <Copy size={14} />
                        <span>{isIndonesia ? "Salin" : "Copy"}</span>
                      </button>
                    </div>
                    <div className="rounded-md border border-border bg-secondary p-4 text-sm leading-6 text-foreground">
                      {selected.prompt ||
                        (isIndonesia ? "Tidak ada prompt." : "No prompt.")}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <h3 className="text-base font-semibold text-foreground lg:text-lg">
                        {isIndonesia ? "Hasil" : "Result"}
                      </h3>
                      {selected.result && (
                        <a
                          href={selected.result}
                          download="dna-ai-design.png"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-[38px] items-center gap-2 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-95"
                        >
                          <Download size={14} />
                          <span>Download</span>
                        </a>
                      )}
                    </div>
                    <div className="overflow-hidden rounded-md border border-border bg-secondary p-3 lg:p-4">
                      {selected.result ? (
                        <img
                          src={selected.result}
                          alt={isIndonesia ? "Hasil AI Design" : "AI Design Result"}
                          className="mx-auto max-h-[70vh] w-auto max-w-full rounded-sm object-contain"
                        />
                      ) : (
                        <div className="rounded-sm border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                          {isIndonesia
                            ? "Gambar hasil tidak tersedia."
                            : "Result image is not available."}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 lg:px-6 lg:py-6">
                  {chatMessages.map((message, index) => (
                    <div
                      key={`${message.role}-${index}`}
                      className={
                        message.role === "user"
                          ? "flex justify-end"
                          : "flex justify-start"
                      }
                    >
                      <div
                        className={
                          message.role === "user"
                            ? "max-w-[85%] rounded-lg border border-border bg-secondary px-4 py-3 text-sm leading-6 text-foreground lg:max-w-[75%] lg:text-base"
                            : "max-w-[90%] rounded-lg border border-border bg-card px-4 py-3 text-sm leading-6 text-foreground lg:max-w-[80%] lg:text-base"
                        }
                      >
                        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {message.role === "user"
                            ? isIndonesia
                              ? "Anda"
                              : "You"
                            : "AI Assistant"}
                        </div>

                        {message.image && (
                          <div className="mb-2.5 overflow-hidden rounded-md border border-border bg-background">
                            <img
                              src={message.image}
                              alt={isIndonesia ? "Foto terlampir" : "Attached photo"}
                              className="max-h-72 w-auto max-w-full object-contain"
                            />
                          </div>
                        )}

                        {message.role === "assistant" ? (
                          <div className="prose dark:prose-invert max-w-none text-sm leading-7 text-foreground break-words [&>p]:mb-3 [&>ul]:list-disc [&>ul]:pl-5 [&>ol]:list-decimal [&>ol]:pl-5 [&>code]:bg-secondary [&>code]:px-1.5 [&>code]:py-0.5 [&>code]:rounded-sm">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                a: ({ ...props }) => (
                                  <a
                                    {...props}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-medium text-primary underline underline-offset-4"
                                  />
                                ),
                              }}
                            >
                              {message.content}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          <div className="whitespace-pre-wrap break-words">
                            {message.content}
                          </div>
                        )}

                        {message.role === "assistant" && (
                          <div className="mt-3 flex items-center gap-2 border-t border-border pt-2 text-xs text-muted-foreground">
                            <button
                              type="button"
                              onClick={() => {
                                if (speakingIndex === index) {
                                  stopNaturalVoice();
                                  setSpeakingIndex(null);
                                } else {
                                  stopNaturalVoice();
                                  setSpeakingIndex(index);
                                  speakNaturalVoice({
                                    text: message.content,
                                    locale: locale === "en" ? "en" : "id",
                                    onEnd: () => setSpeakingIndex(null),
                                    onError: () => setSpeakingIndex(null),
                                  });
                                }
                              }}
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-sm px-2 py-1 transition hover:bg-accent hover:text-foreground"
                            >
                              <Volume2 size={13} className="text-primary" />
                              <span>
                                {speakingIndex === index
                                  ? isIndonesia
                                    ? "Hentikan"
                                    : "Stop"
                                  : isIndonesia
                                  ? "Dengarkan suara"
                                  : "Listen"}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {chatLoading && (
                    <div className="flex justify-start">
                      <div className="rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-muted-foreground">
                        {isIndonesia ? "Menyiapkan jawaban..." : "Generating response..."}
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-border bg-background p-3 lg:p-4">
                  <div className="flex items-end gap-2 rounded-lg border border-border bg-card p-2 focus-within:border-primary">
                    <textarea
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          sendConversationMessage();
                        }
                      }}
                      aria-label={isIndonesia ? "Kirim pesan" : "Send a message"}
                      placeholder={isIndonesia ? "Kirim pesan..." : "Send a message..."}
                      disabled={chatLoading}
                      rows={1}
                      className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground lg:text-base"
                    />

                    <button
                      type="button"
                      onClick={sendConversationMessage}
                      disabled={!chatInput.trim() || chatLoading}
                      className="flex h-11 px-4 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-40"
                    >
                      {isIndonesia ? "Kirim" : "Send"}
                    </button>
                  </div>

                  <p className="mt-2 px-1 text-xs text-muted-foreground">
                    {isIndonesia
                      ? "Enter untuk kirim, Shift+Enter untuk baris baru."
                      : "Press Enter to send, Shift+Enter for new line."}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}