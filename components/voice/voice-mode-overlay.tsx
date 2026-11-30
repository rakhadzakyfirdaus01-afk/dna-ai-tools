"use client";

import { useEffect } from "react";
import Image from "next/image";
import { Mic, MicOff, X, Send, Volume2, ArrowLeft } from "lucide-react";

export type VoiceModeStatus =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "paused";

export type VoiceTone = "id-casual" | "id-formal" | "en";

interface VoiceModeOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  status: VoiceModeStatus;
  voiceLevel: number;
  latestReply?: string;
  latestAssistantText?: string;
  isPaused: boolean;
  onTogglePause: () => void;
  onSendNow?: () => void;
  onManualSend?: () => void;
  onStopSpeaking?: () => void;
  locale?: "id" | "en";
  voiceTone?: VoiceTone;
  onVoiceToneChange?: (tone: VoiceTone) => void;
}

export function VoiceModeOverlay({
  isOpen,
  onClose,
  status,
  voiceLevel,
  latestReply = "",
  latestAssistantText = "",
  isPaused,
  onTogglePause,
  onSendNow,
  onManualSend,
  onStopSpeaking,
  locale = "id",
  voiceTone = "id-casual",
  onVoiceToneChange,
}: VoiceModeOverlayProps) {
  const isEnglish = locale === "en" || voiceTone === "en";
  const replyText = latestReply || latestAssistantText;
  const handleSend = onSendNow || onManualSend || (() => {});

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const statusConfig = {
    listening: {
      badge: isEnglish ? "Listening" : "Mendengarkan",
      hint:
        voiceTone === "id-casual"
          ? "Silakan bicara, jawaban dikirim otomatis setelah selesai."
          : isEnglish
          ? "Speak naturally. Reply triggers automatically when done."
          : "Bicaralah dengan jelas, jawaban diproses setelah selesai.",
    },
    thinking: {
      badge: isEnglish ? "Processing" : "Memproses",
      hint: isEnglish
        ? "Preparing your response..."
        : "Menyiapkan jawaban...",
    },
    speaking: {
      badge: isEnglish ? "Speaking" : "Berbicara",
      hint: isEnglish
        ? "Playing voice response."
        : "Memutar jawaban suara.",
    },
    paused: {
      badge: isEnglish ? "Paused" : "Dijeda",
      hint: isEnglish
        ? "Microphone paused. Tap mic below to resume."
        : "Mikrofon dijeda. Ketuk ikon mikrofon untuk melanjutkan.",
    },
    idle: {
      badge: isEnglish ? "Ready" : "Siap",
      hint: isEnglish
        ? "Tap the microphone below to begin."
        : "Ketuk ikon mikrofon di bawah untuk mulai berbicara.",
    },
  }[status];

  const baseScale =
    status === "listening"
      ? 1 + Math.min(voiceLevel, 100) * 0.0025
      : status === "speaking"
      ? 1.04
      : 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEnglish ? "Voice Mode" : "Mode Suara"}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-background text-foreground"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[44px] items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground transition hover:bg-accent"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{isEnglish ? "Back" : "Kembali"}</span>
        </button>

        {onVoiceToneChange && (
          <div className="flex items-center gap-1 rounded-md border border-border bg-secondary p-1">
            {(
              [
                { id: "id-casual", label: "ID Santai" },
                { id: "id-formal", label: "ID Formal" },
                { id: "en", label: "English" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onVoiceToneChange(opt.id)}
                className={`min-h-[36px] rounded-sm px-3 py-1 text-xs font-semibold transition ${
                  voiceTone === opt.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <span className="rounded-sm border border-border bg-card px-3 py-1.5 font-mono text-xs font-semibold text-foreground">
            {statusConfig.badge}
          </span>

          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition hover:bg-accent hover:text-foreground"
            aria-label={isEnglish ? "Close" : "Tutup"}
          >
            <X size={18} />
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 text-center">
        <div
          className="flex h-40 w-40 items-center justify-center rounded-full border-2 border-primary bg-card transition-transform duration-150"
          style={{ transform: `scale(${baseScale})` }}
        >
          <Image
            src="/logo-dna.png"
            alt="DNA AI"
            width={64}
            height={64}
            priority
            className="object-contain"
          />
        </div>

        <div className="mt-8 max-w-md space-y-4">
          <p className="text-sm font-medium text-foreground">
            {statusConfig.hint}
          </p>

          {status === "speaking" && replyText && (
            <div className="max-h-36 overflow-y-auto rounded-md border border-border bg-card p-4 text-left text-xs leading-relaxed text-foreground">
              {replyText}
            </div>
          )}
        </div>
      </main>

      <footer className="flex flex-col items-center border-t border-border bg-card px-4 py-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={isPaused ? "Lanjutkan mikrofon" : "Jeda mikrofon"}
            className={`flex h-12 w-12 items-center justify-center rounded-md border transition ${
              isPaused
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-secondary text-foreground hover:bg-accent"
            }`}
          >
            {isPaused ? <MicOff size={20} /> : <Mic size={20} />}
          </button>

          {status === "speaking" && onStopSpeaking && (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="flex h-12 items-center gap-2 rounded-md border border-border bg-secondary px-4 text-xs font-semibold text-foreground transition hover:bg-accent"
            >
              <Volume2 size={18} />
              <span>{isEnglish ? "Stop Audio" : "Hentikan Suara"}</span>
            </button>
          )}

          {status === "listening" && (
            <button
              type="button"
              onClick={handleSend}
              className="flex h-12 items-center gap-2 rounded-md bg-primary px-5 text-xs font-semibold text-primary-foreground transition hover:opacity-95"
            >
              <Send size={16} />
              <span>{isEnglish ? "Send Now" : "Kirim Sekarang"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Keluar Mode Suara"
            className="flex h-12 w-12 items-center justify-center rounded-md border border-border bg-secondary text-muted-foreground transition hover:bg-accent hover:text-foreground"
          >
            <X size={20} />
          </button>
        </div>
      </footer>
    </div>
  );
}
