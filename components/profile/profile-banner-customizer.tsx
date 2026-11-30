"use client";

import React, { useState } from "react";
import {
  X,
  Image as ImageIcon,
  Video,
  Upload,
  Check,
  RotateCcw,
  Sliders,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import {
  ProfileBannerConfig,
  BANNER_PRESETS,
  BANNER_STORAGE_KEY,
  DEFAULT_BANNER_CONFIG,
  ProfileBannerView,
} from "./profile-media";

interface ProfileBannerCustomizerProps {
  isOpen: boolean;
  onClose: () => void;
  config: ProfileBannerConfig;
  onUpdate: (newConfig: ProfileBannerConfig) => void;
}

export function ProfileBannerCustomizer({
  isOpen,
  onClose,
  config,
  onUpdate,
}: ProfileBannerCustomizerProps) {
  const [localConfig, setLocalConfig] = useState<ProfileBannerConfig>(config);
  const [activeTab, setActiveTab] = useState<"live" | "image">(config.mode);
  const [uploading, setUploading] = useState(false);
  const [selectedCustomFile, setSelectedCustomFile] = useState<File | null>(null);

  if (!isOpen) return null;

  const presetsForTab = BANNER_PRESETS.filter((p) => p.mode === activeTab);

  const handleSelectPreset = (presetId: string) => {
    const updated: ProfileBannerConfig = {
      ...localConfig,
      enabled: true,
      mode: activeTab,
      presetId,
      customUrl: null, // Clear custom URL when selecting preset
    };
    setLocalConfig(updated);
    onUpdate(updated);
  };

  const handleCustomFileUpload = async (file: File) => {
    setSelectedCustomFile(file);
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("image", file); // Uses existing upload route with resource_type auto

      const res = await fetch("/api/profile", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal mengupload background");
      }

      if (data.image) {
        const isVideo = file.type.startsWith("video/") || file.name.endsWith(".mp4") || file.name.endsWith(".webm");
        const updated: ProfileBannerConfig = {
          ...localConfig,
          enabled: true,
          mode: isVideo ? "live" : "image",
          customUrl: data.image,
          customType: isVideo ? "video" : "image",
        };
        setLocalConfig(updated);
        onUpdate(updated);
        toast.success(
          isVideo
            ? "Live Video Background berhasil dipasang!"
            : "Foto Background berhasil dipasang!"
        );
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal mengunggah file background");
    } finally {
      setUploading(false);
    }
  };

  const handleResetToDefault = () => {
    setLocalConfig(DEFAULT_BANNER_CONFIG);
    onUpdate(DEFAULT_BANNER_CONFIG);
    try {
      localStorage.setItem(BANNER_STORAGE_KEY, JSON.stringify(DEFAULT_BANNER_CONFIG));
    } catch {}
    toast.success("Background direset ke bawaan DNA AI");
  };

  const handleToggleEnabled = (enabled: boolean) => {
    const updated = { ...localConfig, enabled };
    setLocalConfig(updated);
    onUpdate(updated);
  };

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border bg-card p-4 text-card-foreground shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3 sm:pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-primary">
              <Sliders size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground sm:text-lg">
                Kustomisasi Background
              </h3>
              <p className="text-xs text-muted-foreground">
                Pilih latar preset atau unggah gambar/video sendiri.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition hover:bg-accent"
          >
            <X size={18} />
          </button>
        </div>

        <div className="my-4 overflow-hidden rounded-md border border-border bg-background sm:my-5">
          <div className="flex items-center justify-between border-b border-border bg-secondary px-3 py-1.5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5 font-medium text-foreground">
              <Eye size={13} className="text-primary" />
              <span>Preview Tampilan Profil</span>
            </span>
            <span>{localConfig.enabled ? "Aktif" : "Nonaktif"}</span>
          </div>

          <div className="relative">
            <ProfileBannerView config={localConfig} className="h-28 w-full sm:h-32" />
            {!localConfig.enabled && (
              <div className="flex h-28 items-center justify-center bg-secondary text-xs text-muted-foreground sm:h-32">
                Background dinonaktifkan
              </div>
            )}
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between rounded-md border border-border bg-secondary p-3">
          <div>
            <p className="text-xs font-semibold text-foreground">Tampilkan Background</p>
            <p className="text-[11px] text-muted-foreground">
              Aktifkan atau matikan sampul di kartu profil.
            </p>
          </div>

          <input
            type="checkbox"
            checked={localConfig.enabled}
            onChange={(e) => handleToggleEnabled(e.target.checked)}
            aria-label="Tampilkan background profil"
            className="h-5 w-5 cursor-pointer accent-[var(--primary)]"
          />
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2 rounded-md border border-border bg-secondary p-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab("live");
              setLocalConfig((prev) => ({ ...prev, mode: "live" }));
            }}
            className={`flex min-h-[40px] items-center justify-center gap-2 rounded-sm py-2 text-xs font-semibold transition ${
              activeTab === "live"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Video size={15} />
            <span>Animasi</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("image");
              setLocalConfig((prev) => ({ ...prev, mode: "image" }));
            }}
            className={`flex min-h-[40px] items-center justify-center gap-2 rounded-sm py-2 text-xs font-semibold transition ${
              activeTab === "image"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ImageIcon size={15} />
            <span>Gambar Statis</span>
          </button>
        </div>

        <div className="mb-4 space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {activeTab === "live" ? "Pilih Preset Animasi" : "Pilih Preset Gambar"}
          </label>

          <div className="grid max-h-[180px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {presetsForTab.map((preset) => {
              const isSelected =
                localConfig.presetId === preset.id && !localConfig.customUrl;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`flex items-center justify-between rounded-md border p-2.5 text-left transition ${
                    isSelected
                      ? "border-primary bg-secondary text-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-accent"
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: preset.accentColor }}
                      />
                      <p className="truncate text-xs font-semibold text-foreground">{preset.name}</p>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                      {preset.description}
                    </p>
                  </div>

                  {isSelected && (
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check size={12} strokeWidth={3} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-4 rounded-md border border-border bg-secondary p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">
              Upload Background Sendiri
            </span>
            <span className="text-[11px] text-muted-foreground">
              MP4, WebM, GIF, JPG, PNG
            </span>
          </div>

          <div className="flex flex-col items-center gap-2 sm:flex-row">
            <input
              type="file"
              accept="image/*,video/mp4,video/webm"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleCustomFileUpload(file);
              }}
              className="w-full cursor-pointer text-xs text-muted-foreground file:mr-2 file:rounded-sm file:border file:border-border file:bg-card file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground hover:file:bg-accent"
            />
            {uploading && (
              <span className="shrink-0 text-xs text-primary">Mengunggah...</span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4">
          <button
            type="button"
            onClick={handleResetToDefault}
            className="flex min-h-[40px] items-center gap-1.5 text-xs text-muted-foreground transition hover:text-foreground"
          >
            <RotateCcw size={13} />
            <span>Reset Bawaan</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-md bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-95"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
