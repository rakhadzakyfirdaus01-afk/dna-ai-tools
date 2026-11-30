"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/shared/language-provider";
import {
  Smartphone,
  Laptop,
  Apple,
  Download,
  CheckCircle2,
  X,
  Layers,
} from "lucide-react";

interface AppDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type DeviceType = "android" | "windows" | "ios" | "mac";

export default function AppDownloadModal({
  isOpen,
  onClose,
}: AppDownloadModalProps) {
  const { locale } = useLanguage();
  const isId = locale === "id";

  const [activeTab, setActiveTab] = useState<DeviceType>("android");
  const [detectedDevice, setDetectedDevice] = useState<DeviceType>("windows");
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [installSuccess, setInstallSuccess] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const ua = navigator.userAgent.toLowerCase();
    let detected: DeviceType = "windows";

    if (/iphone|ipad|ipod/.test(ua)) {
      detected = "ios";
    } else if (/android/.test(ua)) {
      detected = "android";
    } else if (/macintosh|mac os x/.test(ua)) {
      detected = "mac";
    } else if (/windows|win32/.test(ua)) {
      detected = "windows";
    }

    setDetectedDevice(detected);
    setActiveTab(detected);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const handleInstallPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setInstallSuccess(true);
      }
      setDeferredPrompt(null);
    } else {
      alert(
        isId
          ? "Buka menu browser (ikon titik tiga) lalu pilih 'Install DNA AI' atau 'Tambahkan ke layar utama'."
          : "Open the browser menu (three dots) and choose 'Install DNA AI' or 'Add to Home Screen'."
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-3"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="download-modal-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-border bg-secondary p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="download-modal-title"
                className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                {isId ? "Unduh Aplikasi DNA AI" : "Download DNA AI App"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {isId
                  ? `Perangkat terdeteksi: ${
                      detectedDevice === "android"
                        ? "Android"
                        : detectedDevice === "windows"
                        ? "Windows"
                        : detectedDevice === "ios"
                        ? "iOS (iPhone/iPad)"
                        : "macOS"
                    }`
                  : `Detected device: ${detectedDevice}`}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition hover:bg-accent hover:text-foreground"
              aria-label={isId ? "Tutup dialog" : "Close dialog"}
            >
              <X size={20} />
            </button>
          </div>

          <div
            role="tablist"
            aria-label={isId ? "Pilih platform" : "Choose platform"}
            className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4"
          >
            {(
              [
                { id: "android", label: "Android", icon: Smartphone },
                { id: "windows", label: "Windows", icon: Laptop },
                { id: "ios", label: "iPhone/iPad", icon: Apple },
                { id: "mac", label: "Mac", icon: Layers },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold transition ${
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-accent"
                  }`}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {installSuccess && (
            <div className="flex items-center gap-2 rounded-md border border-border bg-secondary p-3 text-sm text-foreground">
              <CheckCircle2 size={16} className="text-primary" aria-hidden="true" />
              <span>
                {isId ? "DNA AI berhasil dipasang di perangkat." : "DNA AI installed successfully."}
              </span>
            </div>
          )}

          {activeTab === "android" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-md border border-border bg-secondary p-4">
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {isId ? "Paket Android (.apk)" : "Android Package (.apk)"}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {isId
                      ? "Berkas instalasi Android standalone (5.23 MB)."
                      : "Standalone Android installer package (5.23 MB)."}
                  </p>
                </div>
                <a
                  href="/dna-ai.apk"
                  download="DNA-AI-Platform.apk"
                  className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-95"
                >
                  <Download size={16} aria-hidden="true" />
                  <span>{isId ? "Unduh APK" : "Download APK"}</span>
                </a>
              </div>

              <div className="flex flex-col justify-between rounded-md border border-border bg-secondary p-4">
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {isId ? "Pasang via Browser (PWA)" : "Install via Browser"}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {isId
                      ? "Tambahkan langsung ke layar utama tanpa unduhan tambahan."
                      : "Pin to home screen directly from Chrome or Edge."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleInstallPWA}
                  className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-accent"
                >
                  <Smartphone size={16} aria-hidden="true" />
                  <span>{isId ? "Pasang Sekarang" : "Install Now"}</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === "windows" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-md border border-border bg-secondary p-4">
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {isId ? "Setup Windows (.exe)" : "Windows Setup (.exe)"}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {isId
                      ? "Launcher desktop agar terbuka di jendela aplikasi terpisah (73.5 KB)."
                      : "Desktop launcher for a standalone window experience (73.5 KB)."}
                  </p>
                </div>
                <a
                  href="/dna-ai-setup.exe"
                  download="DNA-AI-Platform-Setup.exe"
                  className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-95"
                >
                  <Download size={16} aria-hidden="true" />
                  <span>{isId ? "Unduh Setup (.exe)" : "Download Setup (.exe)"}</span>
                </a>
              </div>

              <div className="flex flex-col justify-between rounded-md border border-border bg-secondary p-4">
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {isId ? "Pasang PWA Desktop" : "Desktop Web App"}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {isId
                      ? "Pasang melalui Edge atau Chrome sebagai aplikasi Windows."
                      : "Install directly using Chrome or Edge."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleInstallPWA}
                  className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-accent"
                >
                  <Laptop size={16} aria-hidden="true" />
                  <span>{isId ? "Pasang PWA" : "Install PWA"}</span>
                </button>
              </div>
            </div>
          )}

          {(activeTab === "ios" || activeTab === "mac") && (
            <div className="rounded-md border border-border bg-secondary p-4 space-y-3">
              <h3 className="text-base font-bold text-foreground">
                {activeTab === "ios"
                  ? isId
                    ? "Pasang di iPhone & iPad"
                    : "Install on iPhone & iPad"
                  : isId
                  ? "Pasang di macOS (Safari / Chrome)"
                  : "Install on macOS"}
              </h3>
              <ol className="list-decimal list-inside space-y-1.5 text-sm text-muted-foreground">
                <li>
                  {activeTab === "ios"
                    ? isId
                      ? "Buka DNA AI melalui browser Safari, lalu ketuk ikon Bagikan (Share)."
                      : "Open DNA AI in Safari and tap the Share icon."
                    : isId
                    ? "Di Chrome atau Safari Mac, buka menu File / Share."
                    : "In Safari or Chrome on Mac, open File or Share."}
                </li>
                <li>
                  {activeTab === "ios"
                    ? isId
                      ? "Pilih 'Tambahkan ke Layar Utama' (Add to Home Screen)."
                      : "Select 'Add to Home Screen'."
                    : isId
                    ? "Pilih 'Add to Dock' atau 'Install DNA AI Platform'."
                    : "Select 'Add to Dock' or 'Install DNA AI Platform'."}
                </li>
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
