"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  Settings,
  Moon,
  Sun,
  Monitor,
  Bell,
  Shield,
  Palette,
  Save,
  Check,
} from "lucide-react";
import { toast } from "sonner";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  const [notification, setNotification] = useState(true);
  const [animations, setAnimations] = useState(true);
  const [autoSave, setAutoSave] = useState(true);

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
          ? "Tema mengikuti sistem aktif"
          : newTheme === "dark"
          ? "Tema Gelap (Matte Carbon) aktif"
          : "Tema Terang (Warm Stone) aktif"
      );
    } catch {}
  }

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch("/api/settings");
        if (!res.ok) throw new Error("Failed to load settings");
        const data = await res.json();
        const settings = data.settings;
        if (!settings) return;
        setTheme(settings.theme);
        setNotification(settings.notifications);
        setAnimations(settings.animations);
        setAutoSave(settings.autoSave);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, [setTheme]);

  async function saveSettings() {
    try {
      setSaving(true);
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          theme,
          notifications: notification,
          animations,
          autoSave,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings");
      toast.success("Pengaturan tersimpan");
    } catch (error) {
      console.error(error);
      toast.error("Gagal menyimpan pengaturan");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <p className="text-muted-foreground">Memuat pengaturan...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 lg:items-center">
        <Settings size={24} className="text-primary" />
        <div>
          <h1 className="text-2xl font-bold text-foreground lg:text-3xl">
            Pengaturan
          </h1>
          <p className="text-sm text-muted-foreground">
            Sesuaikan preferensi dan tema ruang kerja.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-5 lg:p-6">
        <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Palette size={18} className="text-primary" />
          <span>Tema Tampilan</span>
        </h2>

        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              {
                id: "system",
                label: "Ikuti Sistem",
                desc: "Mengikuti mode Gelap atau Terang dari perangkat.",
                icon: Monitor,
              },
              {
                id: "dark",
                label: "Gelap (Matte Carbon)",
                desc: "Permukaan gelap arang dengan kontras tinggi.",
                icon: Moon,
              },
              {
                id: "light",
                label: "Terang (Warm Stone)",
                desc: "Permukaan kertas hangat dengan teks gelap.",
                icon: Sun,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const selected = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleThemeChange(item.id)}
                className={`flex flex-col justify-between rounded-md border p-4 text-left transition ${
                  selected
                    ? "border-primary bg-secondary"
                    : "border-border bg-background hover:bg-accent"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon size={20} className="text-primary" />
                  {selected && <Check size={16} className="text-primary" />}
                </div>
                <div className="mt-4">
                  <h3 className="font-semibold text-foreground">{item.label}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-5 lg:p-6">
        <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Bell size={18} className="text-primary" />
          <span>Preferensi</span>
        </h2>

        <div className="space-y-3">
          <label className="flex items-center justify-between gap-3 rounded-md border border-border bg-secondary p-4">
            <div>
              <span className="block font-medium text-foreground">Notifikasi</span>
              <span className="text-xs text-muted-foreground">Aktifkan notifikasi toast hasil AI.</span>
            </div>
            <input
              type="checkbox"
              checked={notification}
              onChange={(e) => setNotification(e.target.checked)}
              className="h-5 w-5 accent-[var(--primary)]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-md border border-border bg-secondary p-4">
            <div>
              <span className="block font-medium text-foreground">Transisi UI</span>
              <span className="text-xs text-muted-foreground">Aktifkan efek transisi antar panel.</span>
            </div>
            <input
              type="checkbox"
              checked={animations}
              onChange={(e) => setAnimations(e.target.checked)}
              className="h-5 w-5 accent-[var(--primary)]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-md border border-border bg-secondary p-4">
            <div>
              <span className="block font-medium text-foreground">Simpan Riwayat Otomatis</span>
              <span className="text-xs text-muted-foreground">Simpan otomatis riwayat per akun Gmail.</span>
            </div>
            <input
              type="checkbox"
              checked={autoSave}
              onChange={(e) => setAutoSave(e.target.checked)}
              className="h-5 w-5 accent-[var(--primary)]"
            />
          </label>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-5 lg:p-6">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Shield size={18} className="text-primary" />
          <span>Privasi</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Prompt dan riwayat tersimpan per alamat Gmail yang masuk melalui Google Sign-In.
        </p>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={saveSettings}
          disabled={saving}
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50"
        >
          <Save size={16} />
          <span>{saving ? "Menyimpan..." : "Simpan Pengaturan"}</span>
        </button>
      </div>
    </div>
  );
}
