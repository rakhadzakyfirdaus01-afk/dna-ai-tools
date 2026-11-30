"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Download, Smartphone, Laptop, ExternalLink, Check, AlertCircle } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function DnaAiDownloadPage() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installMessage, setInstallMessage] = useState<string | null>(null);
  const [installError, setInstallError] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallPwa = async () => {
    setInstallError(null);
    setInstallMessage(null);
    if (!deferredPrompt) {
      setInstallError(
        "Browser belum memunculkan prompt instalasi otomatis. Gunakan menu browser (titik tiga) lalu pilih 'Install app' atau 'Tambahkan ke layar utama'."
      );
      return;
    }

    try {
      await deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice;
      if (res.outcome === "accepted") {
        setInstallMessage("DNA AI berhasil dipasang ke layar perangkat.");
      }
      setDeferredPrompt(null);
    } catch {
      setInstallError("Gagal menjalankan dialog instalasi browser. Gunakan paket unduhan di bawah.");
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col font-sans"
      style={{
        backgroundColor: "#141413",
        color: "#F4F2EC",
        fontFamily:
          "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* Header */}
      <header
        className="border-b"
        style={{ borderColor: "#363631", backgroundColor: "#141413" }}
      >
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/ai-assistant"
            className="inline-flex min-h-[44px] items-center gap-2.5 font-bold"
            style={{ color: "#F4F2EC" }}
          >
            <Image
              src="/logo-dna.png"
              alt="Logo DNA AI"
              width={28}
              height={28}
              className="object-contain"
            />
            <span>DNA AI Platform</span>
          </Link>

          <Link
            href="/ai-assistant"
            className="inline-flex min-h-[44px] items-center rounded-md px-4 py-2 text-sm font-semibold"
            style={{ backgroundColor: "#FF734F", color: "#141413" }}
          >
            Buka Web Chat
          </Link>
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6">
        <div className="max-w-2xl space-y-4">
          <h1
            className="font-extrabold tracking-tight"
            style={{ fontSize: "clamp(1.85rem, 4vw, 2.75rem)", lineHeight: 1.15 }}
          >
            Unduh Aplikasi DNA AI untuk Android dan Windows
          </h1>
          <p className="text-base leading-relaxed" style={{ color: "#B5B1A6" }}>
            Pasang paket instalasi resmi DNA AI di ponsel Android atau komputer Windows untuk membuka chat AI, riset web terkini, pratinjau kanvas kode, dan mode suara tanpa bilah browser.
          </p>
        </div>

        {installMessage && (
          <div
            role="status"
            className="mt-6 flex items-center gap-2 rounded-md border p-3.5 text-sm"
            style={{ borderColor: "#4ADE80", backgroundColor: "#1E1E1B", color: "#4ADE80" }}
          >
            <Check size={16} aria-hidden="true" />
            <span>{installMessage}</span>
          </div>
        )}

        {installError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2 rounded-md border p-3.5 text-sm"
            style={{ borderColor: "#FCA5A5", backgroundColor: "#1E1E1B", color: "#FCA5A5" }}
          >
            <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span>{installError}</span>
          </div>
        )}

        {/* Download Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Android APK */}
          <div
            className="flex flex-col justify-between rounded-lg border p-6"
            style={{ backgroundColor: "#1E1E1B", borderColor: "#767268" }}
          >
            <div>
              <div className="flex items-center justify-between">
                <span
                  className="inline-flex items-center gap-2 text-base font-bold"
                  style={{ color: "#F4F2EC" }}
                >
                  <Smartphone size={18} aria-hidden="true" />
                  Android APK
                </span>
                <span className="font-mono text-xs" style={{ color: "#B5B1A6" }}>
                  5.23 MB (.apk)
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed" style={{ color: "#B5B1A6" }}>
                Paket Android standalone (dna-ai.apk). Unduh lalu ketuk berkasnya untuk memasang langsung di ponsel Android.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <a
                href="/dna-ai.apk"
                download="DNA-AI-Platform.apk"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-bold"
                style={{ backgroundColor: "#FF734F", color: "#141413" }}
              >
                <Download size={16} aria-hidden="true" />
                <span>Unduh File APK</span>
              </a>

              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: "#767268", backgroundColor: "#141413", color: "#F4F2EC" }}
              >
                Pasang Instan via Browser (PWA)
              </button>
            </div>
          </div>

          {/* Windows EXE */}
          <div
            className="flex flex-col justify-between rounded-lg border p-6"
            style={{ backgroundColor: "#1E1E1B", borderColor: "#767268" }}
          >
            <div>
              <div className="flex items-center justify-between">
                <span
                  className="inline-flex items-center gap-2 text-base font-bold"
                  style={{ color: "#F4F2EC" }}
                >
                  <Laptop size={18} aria-hidden="true" />
                  Windows Desktop
                </span>
                <span className="font-mono text-xs" style={{ color: "#B5B1A6" }}>
                  73.5 KB (.exe)
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed" style={{ color: "#B5B1A6" }}>
                Launcher desktop Windows (dna-ai-setup.exe) agar DNA AI terbuka sebagai jendela aplikasi terpisah dari tab browser biasa.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <a
                href="/dna-ai-setup.exe"
                download="DNA-AI-Platform-Setup.exe"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-bold"
                style={{ borderColor: "#FF734F", backgroundColor: "#141413", color: "#FF734F" }}
              >
                <Download size={16} aria-hidden="true" />
                <span>Unduh Setup Windows (.exe)</span>
              </a>

              <Link
                href="/ai-assistant"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: "#767268", backgroundColor: "#141413", color: "#F4F2EC" }}
              >
                <span>Gunakan Langsung di Browser</span>
                <ExternalLink size={13} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer
        className="border-t py-6 text-xs"
        style={{ borderColor: "#363631", color: "#B5B1A6" }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6">
          <span>DNA AI Platform</span>
          <Link href="/ai-assistant" className="underline" style={{ color: "#F4F2EC" }}>
            Kembali ke AI Assistant
          </Link>
        </div>
      </footer>
    </div>
  );
}
