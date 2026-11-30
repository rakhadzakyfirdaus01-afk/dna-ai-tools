"use client";

import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  Sun,
  Moon,
  Monitor,
  Check,
  Palette,
  Bell,
  Shield,
  User as UserIcon,
  ArrowLeft,
  LogOut,
  Bot,
  Sliders,
  Image as ImageIcon,
} from "lucide-react";
import AppLayout from "@/components/layout/app-layout";
import {
  getCompanionConfig,
  saveCompanionConfig,
  openCompanionCustomizer,
  COMPANION_EVENT_KEY,
  type CompanionConfig,
} from "@/lib/companion-store";
import {
  ProfileAvatar,
  ProfileBannerView,
  type ProfileBannerConfig,
  BANNER_STORAGE_KEY,
  DEFAULT_BANNER_CONFIG,
} from "@/components/profile/profile-media";
import { ProfileBannerCustomizer } from "@/components/profile/profile-banner-customizer";

export default function SettingsPage() {

  const router = useRouter();
  const { data: session, update } = useSession();
  const { theme, setTheme } = useTheme();

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [profileImage, setProfileImage] = useState(
    session?.user?.image ?? "/logo-dna.png"
  );
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState(session?.user?.name ?? "");
  const [savingName, setSavingName] = useState(false);

  const [notification, setNotification] = useState(true);
  const [animations, setAnimations] = useState(true);
  const [autoSave, setAutoSave] = useState(true);

  // DNA Companion (Karakter Kecil)
  const [companionEnabled, setCompanionEnabled] = useState(true);

  // Background Profil (Gaya TikTok Live / Biasa)
  const [bannerConfig, setBannerConfig] = useState<ProfileBannerConfig>(DEFAULT_BANNER_CONFIG);
  const [bannerCustomizerOpen, setBannerCustomizerOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(BANNER_STORAGE_KEY);
      if (saved) {
        setBannerConfig(JSON.parse(saved));
      }
    } catch {}

    const handleBannerUpdate = () => {
      try {
        const saved = localStorage.getItem(BANNER_STORAGE_KEY);
        if (saved) setBannerConfig(JSON.parse(saved));
      } catch {}
    };

    window.addEventListener("dna-profile-bg-updated", handleBannerUpdate);
    return () => {
      window.removeEventListener("dna-profile-bg-updated", handleBannerUpdate);
    };
  }, []);

  const handleUpdateBanner = (newCfg: ProfileBannerConfig) => {
    setBannerConfig(newCfg);
    try {
      localStorage.setItem(BANNER_STORAGE_KEY, JSON.stringify(newCfg));
      window.dispatchEvent(new CustomEvent("dna-profile-bg-updated"));
    } catch {}
  };

  const [bannerUploading, setBannerUploading] = useState(false);

  // Ganti background profil langsung lewat Windows File Explorer (foto bebas / video)
  const handleDirectBackgroundFile = async (file: File) => {
    const isVideo =
      file.type.startsWith("video/") ||
      file.name.endsWith(".mp4") ||
      file.name.endsWith(".webm") ||
      file.name.endsWith(".mov");

    // Instant preview (0 ms)
    const localUrl = URL.createObjectURL(file);
    const instantCfg: ProfileBannerConfig = {
      ...bannerConfig,
      enabled: true,
      mode: isVideo ? "live" : "image",
      customUrl: localUrl,
      customType: isVideo ? "video" : "image",
    };
    handleUpdateBanner(instantCfg);
    toast.success(
      isVideo
        ? "Video LIVE background berhasil dipasang!"
        : "Foto background berhasil dipasang!"
    );

    // Upload ke server agar tersimpan permanen
    try {
      setBannerUploading(true);
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch("/api/profile", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.image) {
        const persistedCfg: ProfileBannerConfig = {
          ...instantCfg,
          customUrl: data.image,
        };
        handleUpdateBanner(persistedCfg);
      }
    } catch (e) {
      console.error("Background upload error:", e);
    } finally {
      setBannerUploading(false);
    }
  };

  useEffect(() => {
    const cfg = getCompanionConfig();
    setCompanionEnabled(cfg.enabled);

    const handleCompanionUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<CompanionConfig>;
      if (customEvent.detail) {
        setCompanionEnabled(customEvent.detail.enabled);
      } else {
        setCompanionEnabled(getCompanionConfig().enabled);
      }
    };

    window.addEventListener(COMPANION_EVENT_KEY, handleCompanionUpdate);
    return () => {
      window.removeEventListener(COMPANION_EVENT_KEY, handleCompanionUpdate);
    };
  }, []);

  const handleToggleCompanion = (enabled: boolean) => {
    const current = getCompanionConfig();
    const updated = { ...current, enabled };
    setCompanionEnabled(enabled);
    saveCompanionConfig(updated);
    if (enabled) {
      toast.success("Karakter kecil (DNA Companion) diaktifkan! ✨");
    } else {
      toast.info("Karakter kecil (DNA Companion) dinonaktifkan");
    }
  };


  // Load Profile from API
  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch("/api/profile");
        if (!response.ok) return;

        const data = await response.json();
        if (data.image) {
          setProfileImage(data.image);
          await update({ image: data.image });
        }
        if (data.name) {
          setName(data.name);
          await update({ name: data.name });
        }
      } catch (error) {
        console.error("Failed to load profile:", error);
      }
    }

    loadProfile();
  }, [update]);

  // Load User Settings from DB
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch("/api/settings");
        if (!res.ok) return;
        const data = await res.json();
        if (data.settings) {
          if (data.settings.theme) {
            setTheme(data.settings.theme);
          }
          if (typeof data.settings.notifications === "boolean") {
            setNotification(data.settings.notifications);
          }
          if (typeof data.settings.animations === "boolean") {
            setAnimations(data.settings.animations);
          }
          if (typeof data.settings.autoSave === "boolean") {
            setAutoSave(data.settings.autoSave);
          }
        }
      } catch (error) {
        console.error("Failed to load settings:", error);
      }
    }

    loadSettings();
  }, [setTheme]);

  // Handle Theme Change
  async function handleThemeChange(newTheme: "light" | "dark" | "system") {
    setTheme(newTheme);
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          theme: newTheme,
          notifications: notification,
          animations,
          autoSave,
        }),
      });
      toast.success(
        newTheme === "system"
          ? "Tema mengikuti perangkat aktif"
          : newTheme === "dark"
          ? "Tema Gelap (Matte Carbon) aktif"
          : "Tema Terang (Warm Stone) aktif"
      );
    } catch {
      // Abaikan error background save
    }
  }

  // Handle Preferences Change
  async function handlePreferenceChange(
    key: "notifications" | "animations" | "autoSave",
    value: boolean
  ) {
    const nextNotif = key === "notifications" ? value : notification;
    const nextAnim = key === "animations" ? value : animations;
    const nextAuto = key === "autoSave" ? value : autoSave;

    if (key === "notifications") setNotification(value);
    if (key === "animations") setAnimations(value);
    if (key === "autoSave") setAutoSave(value);

    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          theme,
          notifications: nextNotif,
          animations: nextAnim,
          autoSave: nextAuto,
        }),
      });
      toast.success("Preferensi berhasil diperbarui");
    } catch {
      toast.error("Gagal menyimpan preferensi");
    }
  }

  // Upload Profile Photo
  async function uploadPhoto() {
    if (!selectedImage) {
      toast.error("Pilih foto terlebih dahulu");
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("image", selectedImage);

      const response = await fetch("/api/profile", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message ?? "Upload foto gagal");
      }

      if (data.image) {
        setProfileImage(data.image);
        await update({ image: data.image });
        setSelectedImage(null);
        toast.success("Foto profil berhasil diperbarui");
      }
    } catch (error) {
      console.error("PROFILE UPLOAD ERROR:", error);
      toast.error(
        error instanceof Error ? error.message : "Gagal mengupload foto"
      );
    } finally {
      setUploading(false);
    }
  }

  // Save Name
  async function saveName() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Nama tidak boleh kosong");
      return;
    }

    if (trimmedName.length > 50) {
      toast.error("Nama maksimal 50 karakter");
      return;
    }

    try {
      setSavingName(true);
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: trimmedName }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message ?? "Gagal memperbarui nama");
      }

      setName(data.name);
      await update({ name: data.name });
      toast.success("Nama berhasil diperbarui");
    } catch (error) {
      console.error("UPDATE NAME ERROR:", error);
      toast.error(
        error instanceof Error ? error.message : "Gagal memperbarui nama"
      );
    } finally {
      setSavingName(false);
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6 lg:space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground lg:text-3xl">
              Pengaturan
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Sesuaikan preferensi, tema, dan informasi profil workspace AI Anda.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/ai-assistant")}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-accent"
          >
            <ArrowLeft size={16} />
            Kembali ke AI Asisten
          </button>
        </div>

        {/* SECTION 1: TEMA TAMPILAN */}
        <section className="rounded-lg border border-border bg-card p-5 lg:p-6">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-secondary text-primary">
                <Palette size={20} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground lg:text-xl">
                  Tema Tampilan
                </h2>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Pilih skema warna antarmuka workspace DNA AI.
                </p>
              </div>
            </div>

            <span className="hidden rounded-sm border border-border bg-secondary px-3 py-1 text-xs font-medium text-foreground sm:inline-block">
              Aktif:{" "}
              {theme === "system"
                ? "Ikuti Sistem"
                : theme === "dark"
                ? "Gelap (Matte Carbon)"
                : "Terang (Warm Stone)"}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <button
              type="button"
              onClick={() => handleThemeChange("system")}
              className={`relative flex flex-col justify-between rounded-md border p-5 text-left transition ${
                theme === "system"
                  ? "border-primary bg-secondary"
                  : "border-border bg-background hover:bg-accent"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-primary">
                  <Monitor size={20} />
                </div>
                {theme === "system" && (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check size={14} className="stroke-[3]" />
                  </div>
                )}
              </div>

              <div className="mt-4">
                <h3 className="font-semibold text-foreground">Ikuti Sistem</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Menyesuaikan otomatis antara Gelap dan Terang sesuai setelan OS.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleThemeChange("dark")}
              className={`relative flex flex-col justify-between rounded-md border p-5 text-left transition ${
                theme === "dark"
                  ? "border-primary bg-secondary"
                  : "border-border bg-background hover:bg-accent"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-primary">
                  <Moon size={20} />
                </div>
                {theme === "dark" && (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check size={14} className="stroke-[3]" />
                  </div>
                )}
              </div>

              <div className="mt-4">
                <h3 className="font-semibold text-foreground">Gelap (Matte Carbon)</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Latar arang gelap matte dengan aksen Signal Vermilion.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleThemeChange("light")}
              className={`relative flex flex-col justify-between rounded-md border p-5 text-left transition ${
                theme === "light"
                  ? "border-primary bg-secondary"
                  : "border-border bg-background hover:bg-accent"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-primary">
                  <Sun size={20} />
                </div>
                {theme === "light" && (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check size={14} className="stroke-[3]" />
                  </div>
                )}
              </div>

              <div className="mt-4">
                <h3 className="font-semibold text-foreground">Terang (Warm Stone)</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Latar kertas batu hangat bersih dengan kontras baca tinggi.
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* SECTION 2: PROFILE USER */}
        <section className="relative overflow-hidden rounded-lg border border-border bg-card p-5 lg:p-6">
          {bannerConfig.enabled && (
            <div className="group relative -mx-5 -mt-5 mb-6 lg:-mx-6 lg:-mt-6">
              <ProfileBannerView
                config={bannerConfig}
                className="h-36 w-full sm:h-44 md:h-48"
              />

              <label className="absolute bottom-3 right-3 flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-md transition hover:bg-accent">
                <ImageIcon size={14} className="text-primary" />
                <span>Ganti Background</span>
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleDirectBackgroundFile(file);
                  }}
                />
              </label>
            </div>
          )}

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-primary">
                <UserIcon size={20} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground lg:text-xl">
                  Profil Akun Gmail
                </h2>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Kelola nama tampilan dan foto profil akun Gmail terhubung.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setBannerCustomizerOpen(true)}
              className="flex min-h-[44px] items-center gap-2 rounded-md border border-border bg-secondary px-3.5 py-2 text-xs font-semibold text-foreground transition hover:bg-accent"
            >
              <Sliders size={14} className="text-primary" />
              <span>Kustomisasi Background</span>
            </button>
          </div>

          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative h-[96px] w-[96px] shrink-0 overflow-hidden rounded-full border-2 border-primary bg-secondary">
              <ProfileAvatar
                src={profileImage}
                alt="Profile"
                size={96}
                className="h-full w-full"
                showLiveBadge={true}
              />
            </div>

            <div className="w-full min-w-0 sm:w-auto">
              <h3 className="text-xl font-semibold text-foreground">
                {name || "Pengguna"}
              </h3>
              <p className="w-full break-all font-mono text-sm text-muted-foreground">
                {session?.user?.email}
              </p>
              <p className="mt-1.5 text-xs font-medium text-primary">
                Terautentikasi via Google Sign-In
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <label
              htmlFor="profile-name"
              className="mb-2 block text-sm font-medium text-foreground"
            >
              Nama Tampilan
            </label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={50}
                placeholder="Masukkan nama Anda"
                className="min-h-[44px] w-full rounded-md border border-border bg-input px-4 py-2 text-sm text-foreground outline-none transition focus:border-primary"
              />

              <button
                type="button"
                onClick={saveName}
                disabled={savingName || !name.trim()}
                className="min-h-[44px] w-full shrink-0 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50 sm:w-auto"
              >
                {savingName ? "Menyimpan..." : "Simpan Nama"}
              </button>
            </div>
          </div>

          <div className="mt-5 border-t border-border pt-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
              <label className="block text-sm font-medium text-foreground">
                Ganti Foto Profil
              </label>
              <span className="text-xs text-muted-foreground">
                Mendukung gambar JPG/PNG maupun video singkat
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                onChange={(e) => {
                  setSelectedImage(e.target.files?.[0] ?? null);
                }}
                className="w-full cursor-pointer text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-secondary file:px-3 file:py-2 file:text-xs file:font-semibold file:text-foreground hover:file:bg-accent"
              />

              <button
                type="button"
                onClick={uploadPhoto}
                disabled={uploading || !selectedImage}
                className="min-h-[44px] w-full shrink-0 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50 sm:w-auto"
              >
                {uploading ? "Mengunggah..." : "Upload Foto / Video"}
              </button>
            </div>

            {selectedImage && (
              <p className="mt-2 text-xs text-foreground">
                <span className="font-semibold">File siap diunggah:</span> {selectedImage.name}
              </p>
            )}
          </div>

          <div className="mt-5 border-t border-border pt-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
              <label className="block text-sm font-medium text-foreground">
                Ganti Background Profil
              </label>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleDirectBackgroundFile(file);
                }}
                className="w-full cursor-pointer text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-secondary file:px-3 file:py-2 file:text-xs file:font-semibold file:text-foreground hover:file:bg-accent"
              />

              <button
                type="button"
                onClick={() => setBannerCustomizerOpen(true)}
                className="flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-md border border-border bg-secondary px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-accent sm:w-auto"
              >
                <Sliders size={14} />
                <span>Pilih Preset</span>
              </button>
            </div>

            {bannerUploading && (
              <p className="mt-2 text-xs text-primary">
                Sedang memproses dan menyimpan background...
              </p>
            )}
          </div>
        </section>

        {/* SECTION 3: PREFERENCES */}
        <section className="rounded-lg border border-border bg-card p-5 lg:p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-secondary text-primary">
              <Bell size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground lg:text-xl">
                Preferensi Aplikasi
              </h2>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Atur notifikasi dan perilaku workspace.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-col justify-between gap-3 rounded-md border border-border bg-secondary p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
                  <Bot size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">
                    Asisten Mini (DNA Companion)
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                    Tampilkan pintasan karakter kecil di sudut layar.
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3 self-end sm:self-auto">
                {companionEnabled && (
                  <button
                    type="button"
                    onClick={() => openCompanionCustomizer()}
                    className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-accent"
                  >
                    <Sliders size={13} />
                    <span>Atur Gaya</span>
                  </button>
                )}

                <input
                  type="checkbox"
                  checked={companionEnabled}
                  onChange={(e) => handleToggleCompanion(e.target.checked)}
                  className="h-5 w-5 accent-[var(--primary)] cursor-pointer"
                  aria-label="Aktifkan DNA Companion"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border border-border bg-secondary p-4">
              <div>
                <h3 className="font-medium text-foreground">Notifikasi Toast</h3>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Tampilkan notifikasi status saat aksi AI selesai.
                </p>
              </div>
              <input
                type="checkbox"
                checked={notification}
                onChange={(e) =>
                  handlePreferenceChange("notifications", e.target.checked)
                }
                aria-label="Aktifkan notifikasi toast"
                className="h-5 w-5 accent-[var(--primary)] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between rounded-md border border-border bg-secondary p-4">
              <div>
                <h3 className="font-medium text-foreground">Transisi UI</h3>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Aktifkan transisi antar-tampilan secara halus.
                </p>
              </div>
              <input
                type="checkbox"
                checked={animations}
                onChange={(e) =>
                  handlePreferenceChange("animations", e.target.checked)
                }
                aria-label="Aktifkan animasi UI"
                className="h-5 w-5 accent-[var(--primary)] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between rounded-md border border-border bg-secondary p-4">
              <div>
                <h3 className="font-medium text-foreground">Simpan Riwayat Otomatis</h3>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Simpan sesi prompt dan jawaban ke riwayat akun Gmail kamu.
                </p>
              </div>
              <input
                type="checkbox"
                checked={autoSave}
                onChange={(e) =>
                  handlePreferenceChange("autoSave", e.target.checked)
                }
                aria-label="Simpan riwayat otomatis"
                className="h-5 w-5 accent-[var(--primary)] cursor-pointer"
              />
            </div>
          </div>
        </section>

        {/* SECTION 4: PRIVACY */}
        <section className="rounded-lg border border-border bg-card p-5 lg:p-6">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-secondary text-primary">
              <Shield size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground lg:text-xl">
                Keamanan & Akun Gmail
              </h2>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Data percakapan dipisahkan per akun Google yang masuk.
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground">
            Prompt, gambar, dan riwayat terkait hanya terhubung ke akun Gmail yang terautentikasi melalui Google OAuth. Untuk berpindah ke akun teman atau akun lain di perangkat ini, gunakan tombol Keluar / Ganti Akun Gmail.
          </p>
        </section>

        {/* SECTION: LOGOUT */}
        <section className="rounded-lg border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-secondary text-primary">
              <LogOut size={18} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Keluar / Ganti Akun Gmail
              </h2>
              <p className="text-xs text-muted-foreground">
                Akhiri sesi di perangkat ini lalu pilih akun Gmail lain.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-95 sm:w-auto"
          >
            <LogOut size={16} />
            <span>Keluar & Pilih Akun Gmail</span>
          </button>
        </section>

        {/* BOTTOM NAVIGATION */}
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => router.push("/ai-assistant")}
            className="min-h-[44px] rounded-md border border-border bg-card px-6 py-2.5 text-sm font-semibold text-foreground transition hover:bg-accent"
          >
            Kembali ke AI Asisten
          </button>
        </div>

        {/* Modal Kustomisasi Background Profil Gaya TikTok */}
        <ProfileBannerCustomizer
          isOpen={bannerCustomizerOpen}
          onClose={() => setBannerCustomizerOpen(false)}
          config={bannerConfig}
          onUpdate={handleUpdateBanner}
        />
      </div>
    </AppLayout>
  );
}